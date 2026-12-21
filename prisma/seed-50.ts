import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding 50+ questions database...")

  // Find existing exam or create one
  let exam = await prisma.exam.findFirst({ where: { name: "IBPS PO" }, include: { stages: true } });
  
  if (!exam) {
    console.error("Exam not found. Please run the initial seed first.");
    return;
  }

  const prelimsStage = exam.stages[0];

  // Generate 20 English Questions
  const englishQuestions = [];
  for (let i = 1; i <= 20; i++) {
    englishQuestions.push({
      examStageId: prelimsStage.id,
      subject: "English",
      topic: "Grammar & Comprehension",
      difficulty: i % 3 === 0 ? "HARD" : (i % 2 === 0 ? "MODERATE" : "EASY"),
      text: `(English Q${i}) Choose the correct synonym for the word "Abundant":\nA. Scarce\nB. Plentiful\nC. Rare\nD. Short`,
      options: [
        { text: "Scarce", isCorrect: false },
        { text: "Plentiful", isCorrect: true },
        { text: "Rare", isCorrect: false },
        { text: "Short", isCorrect: false }
      ]
    });
  }

  // Generate 15 Quant Questions
  const quantQuestions = [];
  for (let i = 1; i <= 15; i++) {
    quantQuestions.push({
      examStageId: prelimsStage.id,
      subject: "Quant",
      topic: "Data Interpretation",
      difficulty: i % 3 === 0 ? "HARD" : (i % 2 === 0 ? "MODERATE" : "EASY"),
      text: `(Quant Q${i}) If a train travels ${100 + i * 10} km in 2 hours, what is its speed in km/hr?`,
      options: [
        { text: `${(100 + i * 10) / 2 - 10}`, isCorrect: false },
        { text: `${(100 + i * 10) / 2}`, isCorrect: true },
        { text: `${(100 + i * 10) / 2 + 10}`, isCorrect: false },
        { text: `${(100 + i * 10)}`, isCorrect: false }
      ]
    });
  }

  // Generate 15 Reasoning Questions
  const reasoningQuestions = [];
  for (let i = 1; i <= 15; i++) {
    reasoningQuestions.push({
      examStageId: prelimsStage.id,
      subject: "Reasoning",
      topic: "Puzzles",
      difficulty: i % 3 === 0 ? "HARD" : (i % 2 === 0 ? "MODERATE" : "EASY"),
      text: `(Reasoning Q${i}) If A is the brother of B, and B is the sister of C. How is A related to C?`,
      options: [
        { text: "Father", isCorrect: false },
        { text: "Brother", isCorrect: true },
        { text: "Uncle", isCorrect: false },
        { text: "Cousin", isCorrect: false }
      ]
    });
  }

  const allQuestionsData = [...englishQuestions, ...quantQuestions, ...reasoningQuestions];
  const createdQuestions = [];

  for (const qData of allQuestionsData) {
    const q = await prisma.question.create({
      data: {
        examStageId: qData.examStageId,
        subject: qData.subject,
        topic: qData.topic,
        difficulty: qData.difficulty,
        text: qData.text,
        options: {
          create: qData.options
        }
      }
    });
    createdQuestions.push(q);
  }

  // Create a new Mock Test with these 50 questions
  const test = await prisma.test.create({
    data: {
      examId: exam.id,
      title: "IBPS PO Prelims - Full Length Mock (50 Qs)",
      type: "FULL_LENGTH",
      status: "PUBLISHED",
      testQuestions: {
        create: createdQuestions.map((q, index) => ({
          questionId: q.id,
          order: index + 1
        }))
      }
    }
  });

  console.log(`Seeding finished. Created Test: ${test.title} with ${createdQuestions.length} questions.`);
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
