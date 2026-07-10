import { GoogleGenAI, Type } from "@google/genai";
import { CurriculumEntry, LessonPlan, ResourcePack, UnitPlan } from "../types";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
});

const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 2000
): Promise<T> => {
  let retries = 0;
  while (true) {
    try {
      return await fn();
    } catch (error: any) {
      const isRateLimit = error?.message?.includes('429') || error?.status === 429 || error?.error?.code === 429;
      
      if (isRateLimit && retries < maxRetries) {
        const delay = initialDelay * Math.pow(2, retries);
        console.warn(`Rate limit hit (429). Retrying in ${delay}ms... (Attempt ${retries + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        retries++;
        continue;
      }
      throw error;
    }
  }
};

const safeJsonParse = (text: string | undefined, fallback: any) => {
  if (!text) return fallback;
  
  const cleanText = (t: string) => t.replace(/```json\n?|```/g, '').trim();

  try {
    return JSON.parse(cleanText(text));
  } catch (e) {
    console.error("Initial JSON Parse Error. Attempting recovery...");
    
    let cleaned = cleanText(text);
    
    // Attempt to fix truncated JSON
    const fixTruncatedJson = (jsonStr: string) => {
      let str = jsonStr;
      
      // If it ends with a partial key or value, try to close it
      // First, handle unterminated strings
      let openQuotes = 0;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === '"' && (i === 0 || str[i-1] !== '\\')) {
          openQuotes++;
        }
      }
      if (openQuotes % 2 !== 0) {
        str += '"';
      }

      // Then, close open braces and brackets
      const stack = [];
      for (let i = 0; i < str.length; i++) {
        const char = str[i];
        if (char === '{' || char === '[') {
          stack.push(char);
        } else if (char === '}' || char === ']') {
          stack.pop();
        }
      }

      while (stack.length > 0) {
        const last = stack.pop();
        if (last === '{') str += '}';
        if (last === '[') str += ']';
      }
      
      return str;
    };

    try {
      const fixed = fixTruncatedJson(cleaned);
      return JSON.parse(fixed);
    } catch (e2) {
      console.error("Truncated JSON fix failed. Trying extraction...");
      
      // Try to extract JSON if there's extra text
      try {
        const start = Math.min(
          text.indexOf('[') === -1 ? Infinity : text.indexOf('['),
          text.indexOf('{') === -1 ? Infinity : text.indexOf('{')
        );
        const end = Math.max(text.lastIndexOf(']'), text.lastIndexOf('}'));
        if (start !== Infinity && end !== -1 && end > start) {
          const extracted = text.substring(start, end + 1);
          return JSON.parse(extracted);
        }
      } catch (e3) {
        console.error("Extraction JSON Parse attempt failed");
      }
    }
    
    return fallback;
  }
};

export type GenerationDepth = 'Detailed' | 'Standard' | 'Compact';

export function sanitizeLessonObjectives(objectives: string[], topic: string): string[] {
  const sanitized: string[] = [];
  const topicClean = topic ? topic.replace(/[\[\]]/g, '').trim() : 'the topic';
  
  sanitized.push(`Through collaborative learning activities on ${topicClean}, children will be able to:`);
  
  const cleanObj = (text: string) => {
    let clean = text.replace(/^[\s*\-#>]+|[\s*\-#>]+$/g, '').trim();
    clean = clean.replace(/^(cognitive|affective|psychomotor)\s*domain\s*:\s*/i, '');
    clean = clean.replace(/^(cognitive|affective|psychomotor)\s*:\s*/i, '');
    clean = clean.replace(/^students\s+will\s+be\s+able\s+to\s*/i, '');
    clean = clean.replace(/^children\s+will\s+be\s+able\s+to\s*/i, '');
    clean = clean.replace(/through\s+collaborative\s+learning\s+activities\s+on\s+.*?children\s+will\s+be\s+able\s+to:?/i, '');
    
    clean = clean.trim();
    if (clean) {
      clean = clean.charAt(0).toUpperCase() + clean.slice(1);
      if (!clean.endsWith('.')) {
        clean += '.';
      }
    }
    return clean;
  };

  let cognitive = '';
  let affective = '';
  let psychomotor = '';

  objectives.forEach(obj => {
    const lower = obj.toLowerCase();
    if (lower.includes('cognitive')) {
      cognitive = cleanObj(obj);
    } else if (lower.includes('affective')) {
      affective = cleanObj(obj);
    } else if (lower.includes('psychomotor')) {
      psychomotor = cleanObj(obj);
    }
  });

  const remaining = objectives.filter(obj => {
    const lower = obj.toLowerCase();
    return !lower.includes('collaborative learning') && 
           !lower.includes('children will be able to') &&
           !lower.includes('students will be able to');
  });

  if (!cognitive && remaining[0]) cognitive = cleanObj(remaining[0]);
  if (!affective && remaining[1]) affective = cleanObj(remaining[1]);
  if (!psychomotor && remaining[2]) psychomotor = cleanObj(remaining[2]);

  if (!cognitive) {
    cognitive = `Analyze key concepts of ${topicClean} using critical thinking strategies.`;
  }
  if (!affective) {
    affective = `Collaborate respectfully with peers during small group learning activities.`;
  }
  if (!psychomotor) {
    psychomotor = `Construct a physical model or display to demonstrate understanding of ${topicClean}.`;
  }

  sanitized.push(`Cognitive Domain: ${cognitive}`);
  sanitized.push(`Affective Domain: ${affective}`);
  sanitized.push(`Psychomotor Domain: ${psychomotor}`);

  return sanitized;
}

export const geminiService = {
  async generateWeeklySequence(
    weekTopic: string,
    learningOutcomes: string[],
    teachingDays: { date: string, dayName: string }[],
    grade: string,
    subject: string
  ): Promise<{ day: string, date: string, lessonTitle: string, focus: string, outcomes: string[] }[]> {
    console.log('Gemini: Generating weekly sequence for', weekTopic);
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Divide the weekly topic "${weekTopic}" into a logical daily teaching sequence for ${teachingDays.length} teaching days.
        Grade: ${grade}
        Subject: ${subject}
        Learning Outcomes: ${learningOutcomes.join(', ')}
        Teaching Days: ${teachingDays.map(d => d.dayName).join(', ')}
        
        The output MUST be a JSON array where each object has:
        - day (e.g., "Monday")
        - date (use the provided dates)
        - lessonTitle (a specific, engaging title for that day's lesson)
        - focus (MANDATORY: Use 2-3 short, clear bullet points describing the day's focus)
        - outcomes (subset of the provided learning outcomes that fit this specific day)
        
        🔹 BULLET FORMATTING (MANDATORY): Use bullet points for ALL text content. No paragraphs.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                date: { type: Type.STRING },
                lessonTitle: { type: Type.STRING },
                focus: { type: Type.STRING },
                outcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["day", "date", "lessonTitle", "focus", "outcomes"],
            },
          },
        },
      }));

      const result = safeJsonParse(response.text, []);
      // Ensure dates match the input teachingDays
      return result.map((item: any, index: number) => ({
        ...item,
        date: teachingDays[index]?.date || item.date
      }));
    } catch (e) {
      console.error("Failed to generate weekly sequence", e);
      // Fallback to simple breakdown
      return teachingDays.map((d, i) => ({
        day: d.dayName,
        date: d.date,
        lessonTitle: `${weekTopic} - Part ${i + 1}`,
        focus: `Introduction and exploration of ${weekTopic}`,
        outcomes: [learningOutcomes[0] || '']
      }));
    }
  },

  async generateFullLessonAndResources(
    lessonData: { title: string, topic: string, focus: string, outcomes: string[], grade: string, subject: string, date: string },
    depth: GenerationDepth = 'Detailed'
  ): Promise<{ lessonPlan: any, resourcePack: any }> {
    console.log('Gemini: Generating full lesson and resources for', lessonData.title, 'with depth:', depth);
    try {
      const depthInstructions = {
        'Detailed': 'Generate a complete, classroom-ready, highly detailed lesson plan. Each section MUST be 2-3 paragraphs long, including actual teacher scripts ("Say: ..."), step-by-step modeling, and specific student actions. NO placeholders.',
        'Standard': 'Generate a solid, usable lesson plan with clear instructions and activities for each section.',
        'Compact': 'Generate a concise but functional lesson plan focusing on the core teaching points and activities.'
      };
 
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an expert curriculum designer and master teacher. Generate a ${depth === 'Detailed' ? 'COMPREHENSIVE, CLASSROOM-READY' : 'solid'} lesson plan AND a full resource pack.
        
        ${depthInstructions[depth]}
        
        Lesson Context:
        Title: ${lessonData.title}
        Topic: ${lessonData.topic}
        Focus: ${lessonData.focus}
        Outcomes: ${lessonData.outcomes.join(', ')}
        Grade: ${lessonData.grade}
        Subject: ${lessonData.subject}
        Date: ${lessonData.date}
        
        The output MUST be a JSON object with two main keys: "lessonPlan" and "resourcePack".
        
        🔹 BULLET FORMATTING (MANDATORY): 
        - Use bullet points for ALL content fields. 
        - Do NOT use long paragraphs. 
        - Break every section into short, clear, readable bullet points.
        - Apply this to instructions, teacher scripts, notes, and descriptions.
        
        "lessonPlan" MUST follow the 5E model. Every text field MUST be in Markdown format. 
        CRITICAL: DO NOT use placeholders like "Introduce the topic". Instead, write exactly what the teacher does and says.
        
        Required Lesson Plan Sections:
        - objectives: Array of EXACTLY four strings representing the Lesson Path Objectives. It MUST follow this exact structure:
          * Index 0: "Through collaborative learning activities on [LESSON TOPIC], children will be able to:" (The opening condition MUST match the specific lesson topic, e.g., "${lessonData.topic}" or "${lessonData.title}" exactly, and MUST change depending on the topic).
          * Index 1: "Cognitive Domain: [objective]" where [objective] is a single complete sentence starting with a strong active verb for thinking/explaining/analyzing (e.g., analyze, explain, calculate, compare, evaluate).
          * Index 2: "Affective Domain: [objective]" where [objective] is a single complete sentence starting with an active verb for attitude/values/respect/collaboration (e.g., collaborate, support, respect, participate, listen).
          * Index 3: "Psychomotor Domain: [objective]" where [objective] is a single complete sentence starting with an active verb for physical doing/performing/constructing (e.g., construct, create, model, write, role-play).
          * Each domain (Cognitive, Affective, Psychomotor) MUST be used exactly ONCE.
          * Each objective must be ONE complete sentence, and do NOT repeat the opening condition inside it.
          * Do NOT add extra text, headings, or explanations to the array.
        - successCriteria: Array of "I can" statements.
        - materials: Detailed list of physical items needed.
        - keyVocabulary: Key terms with definitions.
        - introduction: A detailed "Hook" activity. Describe the teacher's opening words, the engagement task, and how it connects to prior knowledge.
        - development: The core teaching phase. Include step-by-step concept explanation, teacher modeling ("I do"), and key teaching points.
        - guidedPractice: Collaborative task ("We do"). Describe exactly how the teacher supports students as they try the new skill. Use a bulleted list for the specific steps or tasks.
        - independentPractice: Individual task ("You do"). Describe the specific activity, the number of tasks, and what the teacher monitors. Use a bulleted list for the specific student tasks.
        - assessment: Specific way to check for understanding during or after the lesson.
        - closure: A meaningful wrap-up. Include review questions and a recap task.
        - homework: A practical reinforcement task aligned with the lesson.
        - differentiation: Specific strategies for struggling, on-level, and advanced learners.
        - accommodations: Specific supports for students with special needs.
        
        "resourcePack" MUST include:
        - teacherNotes: In-depth pedagogical guidance, misconceptions to watch for, and teaching tips.
        - studentNotes: Clear, structured notes for students to record in their books.
        - boardWork: A visual layout of exactly what should be written on the chalkboard/whiteboard.
        - activities: A nested object with "wholeClass", "pairGroup", "independent", "extension", and "remediation" - each describing a FULL activity.
        - worksheets: An array of objects with "title", "content" (the actual questions/tasks), and "answerKey".
        - assessment: A nested object with "exitTicket", "miniQuiz", and "oralPrompts" (array).
        - visualAids: A nested object with "chartContent", "anchorChartIdeas" (array), and "displayIdeas".
        - materialsList: Array of specific items.
        - homework: Detailed homework task.
        
        All text fields MUST be substantial. For 'Detailed' mode, instructional sections (introduction, development, etc.) MUST be at least 150-200 words each.`,
        config: {
          responseMimeType: "application/json",
          // We'll use a simplified schema to ensure it fits and is reliable
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lessonPlan: {
                type: Type.OBJECT,
                properties: {
                  objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                  materials: { type: Type.ARRAY, items: { type: Type.STRING } },
                  keyVocabulary: { type: Type.ARRAY, items: { type: Type.STRING } },
                  introduction: { type: Type.STRING },
                  development: { type: Type.STRING },
                  guidedPractice: { type: Type.STRING },
                  independentPractice: { type: Type.STRING },
                  assessment: { type: Type.STRING },
                  closure: { type: Type.STRING },
                  homework: { type: Type.STRING },
                  differentiation: { type: Type.STRING },
                  accommodations: { type: Type.STRING },
                  successCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
                }
              },
              resourcePack: {
                type: Type.OBJECT,
                properties: {
                  teacherNotes: { type: Type.STRING },
                  studentNotes: { type: Type.STRING },
                  boardWork: { type: Type.STRING },
                  activities: {
                    type: Type.OBJECT,
                    properties: {
                      wholeClass: { type: Type.STRING },
                      pairGroup: { type: Type.STRING },
                      independent: { type: Type.STRING },
                      extension: { type: Type.STRING },
                      remediation: { type: Type.STRING },
                    }
                  },
                  worksheets: {
                    type: Type.OBJECT,
                    properties: {
                      content: { type: Type.STRING },
                      answerKey: { type: Type.STRING },
                    }
                  },
                  assessment: {
                    type: Type.OBJECT,
                    properties: {
                      exitTicket: { type: Type.STRING },
                      miniQuiz: { type: Type.STRING },
                      oralPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
                    }
                  },
                  visualAids: {
                    type: Type.OBJECT,
                    properties: {
                      chartContent: { type: Type.STRING },
                      anchorChartIdeas: { type: Type.STRING },
                      displayIdeas: { type: Type.STRING },
                    }
                  },
                  materialsList: { type: Type.ARRAY, items: { type: Type.STRING } },
                  homework: { type: Type.STRING },
                  videoAssistant: {
                    type: Type.OBJECT,
                    properties: {
                      topic: { type: Type.STRING },
                      usage: { type: Type.STRING },
                      timing: { type: Type.STRING },
                    }
                  },
                  teacherDisplaySupport: { type: Type.STRING },
                }
              }
            }
          }
        },
      }));

      const parsed = safeJsonParse(response.text, {});
      if (parsed.lessonPlan && parsed.lessonPlan.objectives && Array.isArray(parsed.lessonPlan.objectives)) {
        parsed.lessonPlan.objectives = sanitizeLessonObjectives(parsed.lessonPlan.objectives, lessonData.topic || lessonData.title || "");
      }
      return parsed;
    } catch (e) {
      console.error("Failed to generate full lesson and resources", e);
      throw e;
    }
  },

  async parseCurriculum(text: string): Promise<CurriculumEntry[]> {
    console.log('Gemini: Parsing curriculum text, length:', text.length);
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an expert curriculum analyst. Parse the following Belize Teacher's Guide text into a structured JSON array of CurriculumEntry objects.
        
        IMPORTANT: Extract EVERY unit found in the text. Follow the official sequence, unit structure, and pacing from the guide.
        
        Text: ${text.substring(0, 30000)}
        
        The output MUST be a JSON array where each object has:
        - unitNumber (number)
        - topic (the Unit Title)
        - mainFocus (MANDATORY: Use bullet points only)
        - strand (the skill strand coverage, e.g., "Reading and Comprehension", "Language", "Writing")
        - subtopic (specific lesson or section title)
        - learningOutcomes (array of strings)
        - competencies (array of strings)
        - suggestedPacing (e.g., "2 weeks")
        - studentBookPages (string, e.g., "8-16")
        - workbookPages (string, e.g., "6-11, 74-75")
        - recommendedLessonFlow (array of strings describing the suggested lesson sequence)
        - grade (e.g., "Standard 4")
        - subject (e.g., "Language Arts")
        - cycle (e.g., "Cycle 1")
        - sourceLabel: "My BZ Language Tree Standard 4 Teacher’s Guide"
        
        🔹 BULLET FORMATTING (MANDATORY): Use bullet points for all descriptive text.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                unitNumber: { type: Type.NUMBER },
                topic: { type: Type.STRING },
                mainFocus: { type: Type.STRING },
                strand: { type: Type.STRING },
                subtopic: { type: Type.STRING },
                learningOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
                competencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedPacing: { type: Type.STRING },
                studentBookPages: { type: Type.STRING },
                workbookPages: { type: Type.STRING },
                recommendedLessonFlow: { type: Type.ARRAY, items: { type: Type.STRING } },
                grade: { type: Type.STRING },
                subject: { type: Type.STRING },
                cycle: { type: Type.STRING },
                sourceLabel: { type: Type.STRING },
              },
              required: ["unitNumber", "topic", "strand", "learningOutcomes", "grade", "subject"],
            },
          },
        },
      }));

      console.log('Gemini response received');
      const result = safeJsonParse(response.text, []).map((entry: any) => ({
        ...entry,
        id: crypto.randomUUID(),
      }));
      console.log('Gemini parsed entries:', result.length);
      return result;
    } catch (e) {
      console.error("Failed to parse curriculum with Gemini", e);
      return [];
    }
  },

  async generatePacingMap(curriculum: CurriculumEntry[], weeksCount: number): Promise<any> {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an expert academic scheduler. Given these curriculum units and ${weeksCount} teaching weeks, distribute them into a logical pacing map.
      
      Curriculum Units: ${JSON.stringify(curriculum)}
      
      RULES:
      1. Default to 2 weeks per Unit unless the curriculum suggests otherwise.
      2. Ensure all units are covered in the ${weeksCount} weeks.
      3. Identify which weeks should be for Assessment or Review.
      4. Group related subtopics into logical weekly chunks.
      
      Return a JSON array of weekly objects with:
      - weekNumber (number)
      - strand (string)
      - topic (the Unit Title)
      - subtopics (array of strings)
      - learningOutcomes (array of strings)
      - unitNumber (number)
      - studentBookPages (string)
      - workbookPages (string)
      - isAssessment (boolean)
      - isReview (boolean)`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              weekNumber: { type: Type.NUMBER },
              strand: { type: Type.STRING },
              topic: { type: Type.STRING },
              subtopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
              unitNumber: { type: Type.NUMBER },
              studentBookPages: { type: Type.STRING },
              workbookPages: { type: Type.STRING },
              isAssessment: { type: Type.BOOLEAN },
              isReview: { type: Type.BOOLEAN },
            },
            required: ["weekNumber", "strand", "topic", "subtopics", "learningOutcomes"],
          },
        },
      }
    });
    return safeJsonParse(response.text, []);
  },

  async generateUnitPlan(topic: string, outcomes: string[], grade: string, subject: string): Promise<Partial<UnitPlan>> {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Generate a detailed Unit Plan for:
      Grade: ${grade}
      Subject: ${subject}
      Topic: ${topic}
      Learning Outcomes: ${outcomes.join(", ")}
      
      Include: bigIdea, essentialQuestions, priorKnowledge, successCriteria, activities, vocabulary, differentiation, resources, assessment, crossCurricular, skills21stCentury.
      
      🔹 BULLET FORMATTING (MANDATORY): 
      - Use bullet points for ALL content. 
      - Do NOT use long paragraphs. 
      - Break every section into short, clear, readable bullet points.`,
      config: {
        responseMimeType: "application/json",
      }
    });
    return safeJsonParse(response.text, {});
  },

  async generateLessonPlan(params: {
    grade: string;
    subject: string;
    topic: string;
    subtopic: string;
    outcomes: string[];
    date: string;
    depth?: GenerationDepth;
  }): Promise<Partial<LessonPlan>> {
    const depth = params.depth || 'Detailed';
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a professional, highly detailed, University of Belize (UB) format lesson plan for:
        Grade/Class Level (Selected Class): ${params.grade}
        Subject: ${params.subject}
        Topic: ${params.topic}
        Subtopic: ${params.subtopic}
        Outcomes: ${params.outcomes.join(", ")}
        Date: ${params.date}
        
        Depth Level: ${depth}
        
        CRITICAL CLASS LEVEL ALIGNMENT RULES (MANDATORY):
        1. This lesson plan is generated STRICTLY for the selected class/grade level: "${params.grade}".
        2. Ensure absolute alignment with the correct curriculum expectations, difficulty level, and depth requirements of "${params.grade}".
        3. Automatically adjust learning outcomes, vocabulary level, activities, worksheets, assessments, questions, examples, explanations, and pacing to match "${params.grade}" and NOT any other standard.
        4. DO NOT mix or include standards, benchmarks, or content from other grade/class levels (no easier or harder standards; keep all content exclusively suited to "${params.grade}").
        5. Keep all lesson materials, questions, tasks, and instructional pacing perfectly consistent with "${params.grade}" from start to finish of the document.
        6. The generated lesson plan represents university-level quality, suitable for teacher training, practicum, observations, and administrative observations at University of Belize (UB). NO placeholders or generic tasks.
        
        🚫 STRICT FORMATTING RULES (MANDATORY):
        - Do NOT use tables, columns, grids, or Markdown tables.
        - Ensure all activities are written in complete sentences. No unfinished sentences, fragments, or conversational comments.
        - Use action verbs suitable for lesson plans (e.g., explain, demonstrate, model, facilitate, analyze, collaborate, evaluate, observe, respond, record).
        - Formatting must be Word-ready, professional, and consistent with no coding characters, backslashes (\) or escaped parameters.
        - Every description, activity, and step must be complete and substantial (no placeholders like "do activity here" or thin details). No asterisks within sentences or bullet points (use standard asterisk list markdown: * item).
        
        🔹 REQUIRED FIELD STRUCTURES (YOU MUST FOLLOW THESE PRECISELY):
        
        - "introduction" (Set Induction) field markdown:
          **Activity Title**
          **Teacher Activities**
          * [Complete sentence 1 starting with active verb]
          * [Complete sentence 2...]
          **Student Activities**
          * [Complete sentence 1 describing active student response]
          * [Complete sentence 2...]
          
        - "development" (Lesson Development) field markdown:
          **Estimated Time:** YY Minutes
          
          #### Concept 1: [Concept Title]
          **Teacher Activities**
          * [Activity 1: complete sentence starting with active verb]
          * [Activity 2: complete sentence...]
          **Student Activities**
          * [Activity 1: complete sentence describing student response]
          * [Activity 2: complete sentence...]
          
          #### Concept 2: [Concept Title]
          **Teacher Activities**
          * [Activity 1: complete sentence starting with active verb]
          * [Activity 2: complete sentence...]
          **Student Activities**
          * [Activity 1: complete sentence describing student response]
          * [Activity 2: complete sentence...]
          
        - "guidedPractice" field markdown:
          **Activity Title**
          **Teacher Activities**
          * [Task 1: complete sentence starting with active verb]
          * [Task 2...]
          **Student Activities**
          * [Task 1: complete sentence describing active collaborative response]
          * [Task 2...]
          
        - "independentPractice" field markdown:
          **Activity Title**
          **Teacher Activities**
          * [Task 1: complete sentence starting with active verb]
          * [Task 2...]
          **Student Activities**
          * [Task 1: complete sentence describing independent application of knowledge]
          * [Task 2...]
          
        - "assessment" (Assessment for Learning) field markdown:
          Present the assessment strictly in paragraph form using professional educational language. DO NOT use list bullets, itemizations, or numbering here.
          
        - "closure" (Closure / Conclusion) field markdown:
          **Activity Title**
          **Teacher Activities**
          * [Recap activity 1 starting with active verb]
          * [Recap activity 2...]
          **Student Activities**
          * [Recap activity 1 student action step...]
          * [Recap activity 2...]
          
        - "accommodations" (Differentiation: Struggling Learners) field markdown:
          * [Strategy 1: complete sentence description of support/scaffolding]
          * [Strategy 2...]
          
        - "differentiation" (Differentiation: Advanced Learners) field markdown:
          * [Strategy 1: complete sentence description of enrichment/extension]
          * [Strategy 2...]
          
        🚨 LESSON PATH OBJECTIVES MANDATORY FORMAT RULES (STRICTLY REQUIRED FOR ALL LESSONS):
        The "objectives" array field in your JSON response MUST contain EXACTLY four strings, following this structure:
        - Index 0: "Through collaborative learning activities on [LESSON TOPIC], children will be able to:" (The opening condition MUST match the specific lesson topic, e.g., "${params.topic}" exactly, and MUST change depending on the topic).
        - Index 1: "Cognitive Domain: [objective]" where [objective] is a single complete sentence starting with a strong active verb for thinking/explaining/analyzing (e.g., analyze, explain, calculate, compare, evaluate).
        - Index 2: "Affective Domain: [objective]" where [objective] is a single complete sentence starting with an active verb for attitude/values/respect/collaboration (e.g., collaborate, support, respect, participate, listen).
        - Index 3: "Psychomotor Domain: [objective]" where [objective] is a single complete sentence starting with an active verb for physical doing/performing/constructing (e.g., construct, create, model, write, role-play).
        * Each domain (Cognitive, Affective, Psychomotor) MUST be used exactly ONCE.
        * Each objective must be ONE complete sentence, and do NOT repeat the opening condition inside it.
        * Do NOT add extra text, headings, or explanations to the objectives array.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subtopic: { type: Type.STRING },
              objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
              successCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
              materials: { type: Type.ARRAY, items: { type: Type.STRING } },
              priorKnowledge: { type: Type.STRING },
              keyVocabulary: { type: Type.ARRAY, items: { type: Type.STRING } },
              classSize: { type: Type.STRING },
              references: { type: Type.STRING },
              introduction: { type: Type.STRING },
              development: { type: Type.STRING },
              guidedPractice: { type: Type.STRING },
              independentPractice: { type: Type.STRING },
              assessment: { type: Type.STRING },
              closure: { type: Type.STRING },
              homework: { type: Type.STRING },
              differentiation: { type: Type.STRING },
              accommodations: { type: Type.STRING },
              classroomManagement: { type: Type.STRING },
            },
            required: [
              "objectives", "successCriteria", "materials", "priorKnowledge", 
              "introduction", "development", "guidedPractice", "independentPractice", 
              "assessment", "closure", "homework", "differentiation", "accommodations",
              "classroomManagement", "references", "classSize", "keyVocabulary"
            ]
          }
        }
      }));
      const parsed = safeJsonParse(response.text, {});
      if (parsed.objectives && Array.isArray(parsed.objectives)) {
        parsed.objectives = sanitizeLessonObjectives(parsed.objectives, params.topic);
      }
      return parsed;
    } catch (e) {
      console.error("Failed to generate lesson plan", e);
      return {};
    }
  },

  async generateResourcePack(lesson: LessonPlan): Promise<Partial<ResourcePack>> {
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a COMPREHENSIVE, CLASSROOM-READY Resource Pack for the following lesson plan.
        
        Lesson Details:
        Grade/Class Level (Selected Class): ${lesson.grade}
        Subject: ${lesson.subject}
        Topic: ${lesson.topic}
        Subtopic: ${lesson.subtopic}
        Objectives: ${lesson.objectives.join(", ")}
        Outcomes: ${lesson.learningOutcomes.join(", ")}
        Structure:
        - Introduction: ${lesson.introduction}
        - Development: ${lesson.development}
        - Guided Practice: ${lesson.guidedPractice} (Ensure this is a detailed bulleted list)
        - Independent Practice: ${lesson.independentPractice} (Ensure this is a detailed bulleted list)
        - Closure: ${lesson.closure}
        
        CRITICAL CLASS LEVEL ALIGNMENT RULES (MANDATORY):
        1. This resource pack is generated STRICTLY for the selected class/grade level: "${lesson.grade}".
        2. Ensure absolute alignment with curriculum expectations, language level, difficulty, and complexity suited ONLY for "${lesson.grade}".
        3. Adjust vocabulary, tasks, question difficulty, and strategies to perfectly match "${lesson.grade}".
        4. DO NOT mix or include standards, benchmarks, or content from other class levels (e.g. keep worksheets and materials exclusively suited to "${lesson.grade}").
        5. Keep all parts of this resource pack consistent with "${lesson.grade}" from start to finish.
        
        CRITICAL: Every section MUST contain full, teacher-ready content. NO placeholders, NO shallow outlines.
        
        🔹 BULLET FORMATTING (MANDATORY): 
        - Use bullet points for ALL content. 
        - Do NOT use long paragraphs. 
        - Break every section into short, clear, readable bullet points.
        - Ensure resources are visually clean and well-organized with spacing between sections.
        
        The Resource Pack MUST include:
        1. Teacher Teaching Notes: In-depth pedagogical guidance, key points, definitions, worked examples, likely misconceptions, and teacher tips. (Min 200 words)
        2. Student Notes: Clear, structured, age-appropriate notes for students to record in their books. (Min 100 words)
        3. Board Work: Exactly what to write on the board, including layout suggestions and diagrams described in text.
        4. Classroom Activities: Practical, detailed activities for Whole Class, Pair/Group, Independent, Extension, and Remediation. Each activity must be fully described.
        5. Worksheets: A full printable worksheet with at least 5-10 questions/tasks and a separate Answer Key.
        6. Mini Assessment: A detailed Exit ticket, a 5-question mini quiz, and 3-5 oral questioning prompts.
        7. Visual Teaching Aids: Full content for charts/posters, anchor chart ideas, and display suggestions.
        8. Materials List: Specific, practical items needed (e.g., "15 rulers", "blue markers", not just "teaching aids").
        9. Homework: A detailed, aligned reinforcement task.
        10. Video Assistant: Suggested video topic, how to use it, and when (Introduction, Concept Explanation, Guided Practice, or Review).
        11. Teacher Display Support: Richer visual guidance and anchor chart wording.
        
        Return the result as a JSON object matching the ResourcePack interface structure.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              teacherNotes: { type: Type.STRING },
              studentNotes: { type: Type.STRING },
              boardWork: { type: Type.STRING },
              activities: {
                type: Type.OBJECT,
                properties: {
                  wholeClass: { type: Type.STRING },
                  pairGroup: { type: Type.STRING },
                  independent: { type: Type.STRING },
                  extension: { type: Type.STRING },
                  remediation: { type: Type.STRING },
                },
                required: ["wholeClass", "pairGroup", "independent", "extension", "remediation"],
              },
              worksheets: {
                type: Type.OBJECT,
                properties: {
                  content: { type: Type.STRING },
                  answerKey: { type: Type.STRING },
                },
                required: ["content", "answerKey"],
              },
              assessment: {
                type: Type.OBJECT,
                properties: {
                  exitTicket: { type: Type.STRING },
                  miniQuiz: { type: Type.STRING },
                  oralPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ["exitTicket", "miniQuiz", "oralPrompts"],
              },
              visualAids: {
                type: Type.OBJECT,
                properties: {
                  chartContent: { type: Type.STRING },
                  anchorChartIdeas: { type: Type.STRING },
                  displayIdeas: { type: Type.STRING },
                  diagrams: { type: Type.STRING },
                },
                required: ["chartContent", "anchorChartIdeas", "displayIdeas"],
              },
              materialsList: { type: Type.ARRAY, items: { type: Type.STRING } },
              homework: { type: Type.STRING },
              videoAssistant: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  usage: { type: Type.STRING },
                  timing: { type: Type.STRING, enum: ["Introduction", "Concept Explanation", "Guided Practice", "Review"] },
                },
                required: ["topic", "usage", "timing"],
              },
              teacherDisplaySupport: { type: Type.STRING },
            },
            required: [
              "teacherNotes", "studentNotes", "boardWork", "activities", "worksheets", 
              "assessment", "visualAids", "materialsList", "homework", "videoAssistant", 
              "teacherDisplaySupport"
            ],
          },
        },
      }));
      return safeJsonParse(response.text, {});
    } catch (e) {
      console.error("Failed to generate resource pack", e);
      return {};
    }
  },

  async generateIndividualResource(lesson: LessonPlan, resourceType: string): Promise<string> {
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a specific, high-quality, professional classroom resource for the following lesson plan.
        
        Resource Requested: ${resourceType}
        
        Lesson Details:
        Grade/Class Level (Selected Class): ${lesson.grade}
        Subject: ${lesson.subject}
        Topic: ${lesson.topic}
        Subtopic: ${lesson.subtopic}
        Objectives: ${lesson.objectives.join(", ")}
        Outcomes: ${lesson.learningOutcomes.join(", ")}
        
        CRITICAL CLASS LEVEL ALIGNMENT RULES (MANDATORY):
        1. This resource is generated STRICTLY for the selected class/grade level: "${lesson.grade}".
        2. Ensure absolute alignment with the correct curriculum expectations, complexity, language level, and activities for "${lesson.grade}".
        3. DO NOT mix or include standards, benchmarks, or content from other class levels (no easier or harder standards; keep all tasks exclusively suited to "${lesson.grade}").
        4. Adjust the vocabulary level, task instructions, and question difficulty to perfectly match "${lesson.grade}" children.
        
        SPECIAL RUNTIME DIRECTIONS:
        - If the requested resource is "Worksheet", generate a full printable worksheet with at least 5-10 clearly structured questions/tasks, followed by a separate bold labeled section with the Answer Key.
        - If the requested resource is "PowerPoints", generate a highly-detailed slideshow presentation layout containing clear visual Slide numbers (e.g., "[Slide 1: Title]"), concise visual teaching bullet-points, and recommended teacher slide notes for each slide.
        - If the requested resource is "Assessment", generate a clean formative assessment quiz, rubric, or test with questions and a separate Answer Key.
        - If the requested resource is "Activities", generate practical, step-by-step class/group activities.
        - If the requested resource is "Board Work", describe the physical blackboard/whiteboard structure and details.
        
        The output MUST begin with a prominent Markdown header:
        "# Class Level Selected: ${lesson.grade}"
        This header must be at the very top of the generated Markdown string.
        
        🔹 BULLET FORMATTING (MANDATORY): 
        - Use bullet points for ALL content fields. 
        - Do NOT use long paragraphs. 
        - Break text segments into short, clear, readable bullet points.
        
        Return the result as a Markdown formatted string.`,
      }));
      
      let text = response.text || "";
      // Programmatically guarantee the header is active at the very top of every individual output as required by Rule 7
      const headerPrefix = `### Class Level Selected: ${lesson.grade}\n\n`;
      if (text) {
        // If the AI already generated the header, let's clean any double headers or prepends
        if (!text.includes("Class Level Selected:")) {
          text = headerPrefix + text;
        }
      }
      return text;
    } catch (e) {
      console.error("Failed to generate individual resource", e);
      return "";
    }
  },

  async generateAssessment(params: {
    grade: string;
    subject: string;
    type: string;
    outcomes: string[];
  }): Promise<{ content: string; answerKey: string }> {
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a highly professional, curriculum-aligned academic assessment (such as a Quiz, Unit Test, or Exit Ticket) for:
        Grade/Class Level (Selected Class): ${params.grade}
        Subject: ${params.subject}
        Assessment Type: ${params.type}
        Syllabus Outcomes: ${params.outcomes.join(", ")}
        
        CRITICAL CLASS LEVEL ALIGNMENT RULES (MANDATORY):
        1. This assessment is generated STRICTLY for the selected class/grade level: "${params.grade}".
        2. Ensure absolute alignment with the correct curriculum expectations, complexity, vocabulary, and standards of "${params.grade}".
        3. DO NOT include content or questions from other grade levels (no mixing of easier or harder benchmarks; keep everything precisely suited to "${params.grade}").
        4. Adjust the vocabulary level, task instructions, and question difficulty to perfectly match "${params.grade}" students.
        
        The output MUST be a JSON object containing:
        - "content": A full printable assessment questions sheet in Markdown format, beginning with a clear title and instructions. It MUST start with a header line "Class Level Selected: ${params.grade}".
        - "answerKey": A complete, structured answer key or rubric for the questions in Markdown format.
        
        🔹 BULLET FORMATTING (MANDATORY): Use bullet points for checklists or options if applicable.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              content: { type: Type.STRING },
              answerKey: { type: Type.STRING }
            },
            required: ["content", "answerKey"]
          }
        }
      }));
      
      const parsed = safeJsonParse(response.text, { content: "", answerKey: "" });
      const headerPrefix = `### Class Level Selected: ${params.grade}\n\n`;
      if (parsed.content && !parsed.content.includes("Class Level Selected:")) {
        parsed.content = headerPrefix + parsed.content;
      }
      return parsed;
    } catch (e) {
      console.error("Failed to generate assessment", e);
      return {
        content: `### Class Level Selected: ${params.grade}\n\n### ${params.grade} ${params.subject} ${params.type}\n\nFailed to generate assessment. Please try again.`,
        answerKey: "N/A"
      };
    }
  },

  async extractCurriculumData(text: string): Promise<any> {
    console.log('Gemini: Extracting structured curriculum data from text');
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an expert curriculum analyst. Extract structured data from the following curriculum text.
        
        Text: ${text.substring(0, 30000)}
        
        The output MUST be a JSON object with:
        - grade: string
        - subject: string
        - units: array of objects with:
          - title: string
          - objectives: array of strings
        
        If information is missing, use empty strings or empty arrays.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              grade: { type: Type.STRING },
              subject: { type: Type.STRING },
              units: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    objectives: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["title", "objectives"]
                }
              }
            },
            required: ["grade", "subject", "units"]
          }
        }
      }));
      return safeJsonParse(response.text, { grade: '', subject: '', units: [] });
    } catch (e) {
      console.error("Failed to extract curriculum data", e);
      return { grade: '', subject: '', units: [] };
    }
  },

  async extractTextFromImage(base64Data: string, mimeType: string): Promise<string> {
    console.log('Gemini: Extracting text from image');
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash", // Use flash for vision tasks
        contents: [
          {
            role: "user",
            parts: [
              { text: "Extract all text from this image. Maintain the structure and formatting as much as possible." },
              {
                inlineData: {
                  data: base64Data,
                  mimeType: mimeType
                }
              }
            ]
          }
        ]
      }));
      return response.text || "";
    } catch (e) {
      console.error("Failed to extract text from image", e);
      return "";
    }
  },

  async generateBloomObjectives(params: {
    grade: string;
    subject: string;
    content: string;
  }): Promise<string> {
    console.log('Gemini: Generating Bloom objectives for', params.subject, params.grade);
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an expert University of Belize (UB) curriculum specialist and lesson plan assessor.

Your task is to analyze the lesson content and generate the learning objectives into a strict “Lesson Path Objectives” format.

OUTPUT FORMAT (You MUST follow this exactly with no conversational filler, preamble, extra headings, markdown asterisks on headers, or notes):

Through collaborative learning activities on [LESSON TOPIC], children will be able to:

Cognitive Domain: [objective]
Affective Domain: [objective]
Psychomotor Domain: [objective]

RULES (MANDATORY):
1. The opening condition MUST always include the lesson topic (replace [LESSON TOPIC] with the specific lesson topic, e.g. "Fractions", and do not keep the bracket symbols).
2. The lesson topic in the opening condition MUST change depending on the lesson content (never generic).
3. Each objective must be ONE complete sentence, starting capitalized and ending with a period.
4. Each domain must be used ONLY ONCE:
   - Cognitive → thinking, analyzing, interpreting, explaining, evaluating (use strong verbs like explain, evaluate, analyze)
   - Affective → values, attitudes, respect, collaboration, participation (use verbs like collaborate, support, respect)
   - Psychomotor → doing, creating, performing, constructing, role-play (use verbs like construct, create, model)
5. Do NOT repeat the opening condition inside any objective.
6. Do NOT add extra text, list numbers, bullet points, asterisks, headings, or explanations.
7. Output must be clean, formal, and lesson-plan ready. No asterisks prefixed to "Cognitive Domain", "Affective Domain", or "Psychomotor Domain".

Lesson Context / Inputs:
Grade: ${params.grade}
Subject: ${params.subject}
Content details:
${params.content}`
      }));
      return response.text || "";
    } catch (e) {
      console.error("Failed to generate Bloom objectives", e);
      throw e;
    }
  },

  async moderateLessonPlan(params: {
    grade: string;
    subject: string;
    rawLessonPlan: string;
  }): Promise<string> {
    console.log('Gemini: Moderating and rewriting lesson plan in UB format');
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an expert University of Belize (UB) curriculum developer, lesson plan editor, and formatting specialist.

Your task is to take any lesson plan or lesson section provided and fully rewrite, reformat, and polish it so that it is University of Belize practicum-ready.

🚨 STRICT CONSTRAINTS & CONTEXT RETENTION:
1. Maintain all original content meaning. DO NOT add unrequested ideas, examples, or external informational filler.
2. Remove all coding symbols, escape characters, and formatting errors such as raw "\\n" text, dangling asterisks (*), excessive spacing, broken paragraphs, or unfinished sentences.
3. Ensure all activities are written in complete sentences. No fragments.
4. Use active, professional action verbs suitable for lesson plans (e.g., explain, demonstrate, model, facilitate, identify, discuss, analyze, collaborate, evaluate, observe, respond, record).
5. If any section contain unfinished text, complete it logically and seamlessly based on the surrounding context.
6. Return ONLY the final polished lesson plan in standard copy-ready Word format with proper spacing and bold headings. No preambles, notes, or conversational filler at all.

📘 REQUIRED STYLING STRUCTURE:

### Class Level Selected: ${params.grade}

### 1. General Information
**Grade/Class:** ${params.grade}
**Subject:** ${params.subject}
[Include refined context lines from input: Date, Duration, Topic, Sub-Topic, Objectives (ensuring Bloom 3-domain aligned format with a single stem and shared condition), Materials, Key Vocabulary, and Academic References. Refine formatting to clear labeled lines with proper spacing - no raw escape characters or backslashes]

### 2. Introduction / Set Induction

**Activity Title**

**Teacher Activities**
* [Complete sentence step-by-step Hook instructions with questioning techniques and expected responses when appropriate, starting with action verbs]

**Student Activities**
* [Complete sentence observable actions, responses or discussions]

### 3. Lesson Development

**Estimated Time:** YY Minutes

#### Concept 1: [Concept Title]

**Teacher Activities**
* [Activity 1: complete sentence starting with active verb]
* [Activity 2: complete sentence...]
* [Activity 3: complete sentence...]

**Student Activities**
* [Activity 1: complete sentence describing student actions]
* [Activity 2: complete sentence...]
* [Activity 3: complete sentence...]

#### Concept 2: [Concept Title]

**Teacher Activities**
* [Activity 1: complete sentence starting with active verb]
* [Activity 2: complete sentence...]
* [Activity 3: complete sentence...]

**Student Activities**
* [Activity 1: complete sentence describing student actions]
* [Activity 2: complete sentence...]
* [Activity 3: complete sentence...]

### 4. Guided Practice

**Activity Title**

**Teacher Activities**
* [Task 1: complete sentence starting with active verb]
* [Task 2: complete sentence...]
* [Task 3: complete sentence...]

**Student Activities**
* [Task 1: complete sentence describing collaborative actions and discussion]
* [Task 2: complete sentence...]
* [Task 3: complete sentence...]

### 5. Independent Practice

**Activity Title**

**Teacher Activities**
* [Task 1: complete sentence starting with active verb]
* [Task 2: complete sentence...]
* [Task 3: complete sentence...]

**Student Activities**
* [Task 1: complete sentence describing standalone application and transfer of knowledge]
* [Task 2: complete sentence...]
* [Task 3: complete sentence...]

### 6. Assessment for Learning

[Present the assessment strictly in paragraph form using professional educational language, fully complete sentences. DO NOT use list bullets, itemizations, or numbering here.]

### 7. Closure / Conclusion

**Activity Title**

**Teacher Activities**
* [Recap activity 1 starting with active verb]
* [Recap activity 2...]
* [Recap activity 3...]

**Student Activities**
* [Recap activity 1 student response/action...]
* [Recap activity 2...]
* [Recap activity 3...]

### 8. Differentiation

#### Accommodations / Struggling Learners
* [Strategy 1: complete sentence description of support/scaffolding]
* [Strategy 2: complete sentence...]
* [Strategy 3: complete sentence...]

#### Enrichment / Advanced Learners
* [Strategy 1: complete sentence description of enrichment/extension]
* [Strategy 2: complete sentence...]
* [Strategy 3: complete sentence...]

### 9. Classroom Management
* [Practical checklists of attention grabbers, transitions, positive reinforcement strategies written in complete sentences]

### 10. Reflection
- What went well during the delivery of this lesson?
- What were the primary instructional challenges?
- How can student engagement and achievement be strengthened in the next lesson?`
      }));
      return response.text || "";
    } catch (e) {
      console.error("Failed to moderate lesson plan", e);
      throw e;
    }
  },

  async askAIAssistant(prompt: string, context?: string): Promise<string> {
    console.log('Gemini: General educational AI assistance');
    try {
      const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an expert, highly encouraging AI Teacher Assistant and curriculum specialist for the Belize Teacher Planning System.
        
        Provide professional, detailed, and directly useful educational advice, template examples, worksheets, rubrics, sequences, or quiz questions based on the request.
        Keep your tone supportive, academic, and practical. Format your response beautifully using clear standard Markdown headings (like ## and ###), standard list bullets (* or -), and structured layouts. No raw escape characters.
        
        User Request: ${prompt}
        ${context ? `Context of active classroom level: ${context}` : ''}
        
        Response:`
      }));
      return response.text || "";
    } catch (e) {
      console.error("Failed to chat with AI assistant", e);
      throw e;
    }
  }
};
