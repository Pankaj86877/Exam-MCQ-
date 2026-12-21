import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database...")

  // 1. Create Exam
  const exam = await prisma.exam.create({
    data: {
      name: "IBPS PO",
      organization: "IBPS",
      examType: "Banking",
      status: "PUBLISHED",
      stages: {
        create: {
          name: "Prelims",
          duration: 60,
          totalMarks: 100,
          sections: {
            create: [
              { name: "English Language", subject: "English", totalQuestions: 30, marksPerQuestion: 1, negativeMarking: 0.25, duration: 20 },
              { name: "Quantitative Aptitude", subject: "Quant", totalQuestions: 35, marksPerQuestion: 1, negativeMarking: 0.25, duration: 20 },
              { name: "Reasoning Ability", subject: "Reasoning", totalQuestions: 35, marksPerQuestion: 1, negativeMarking: 0.25, duration: 20 },
            ]
          }
        }
      }
    },
    include: { stages: { include: { sections: true } } }
  });

  const prelimsStage = exam.stages[0];

  // 2. Create Questions
  const q1 = await prisma.question.create({
    data: {
      examStageId: prelimsStage.id,
      subject: "Quant",
      topic: "Simplification",
      difficulty: "EASY",
      text: "What is 15% of 200?",
      options: {
        create: [
          { text: "20" },
          { text: "30", isCorrect: true },
          { text: "40" },
          { text: "50" }
        ]
      }
    }
  });

  const q2 = await prisma.question.create({
    data: {
      examStageId: prelimsStage.id,
      subject: "Reasoning",
      topic: "Syllogism",
      difficulty: "MODERATE",
      text: "Statements: All cats are dogs. Some dogs are birds. Conclusion: Some cats are birds.",
      options: {
        create: [
          { text: "True" },
          { text: "False", isCorrect: true },
          { text: "Cannot be determined" },
          { text: "None of the above" }
        ]
      }
    }
  });

  const q3 = await prisma.question.create({
    data: {
      examStageId: prelimsStage.id,
      subject: "English",
      topic: "Grammar",
      difficulty: "EASY",
      text: "Choose the correct sentence:",
      options: {
        create: [
          { text: "He go to school." },
          { text: "He goes to school.", isCorrect: true },
          { text: "He going to school." },
          { text: "He gone to school." }
        ]
      }
    }
  });

  // 3. Create a Mock Test
  const test = await prisma.test.create({
    data: {
      examId: exam.id,
      title: "IBPS PO Prelims - Mock Test 1",
      type: "FULL_LENGTH",
      status: "PUBLISHED",
      testQuestions: {
        create: [
          { questionId: q1.id, order: 1 },
          { questionId: q2.id, order: 2 },
          { questionId: q3.id, order: 3 },
        ]
      }
    }
  });

  console.log("Seeding finished. Created Test:", test.title);
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
