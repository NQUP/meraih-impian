import { PrismaClient, QuestionStatus, QuizStatus, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const levelDefinitions = [
  { name: "SD", description: "Sekolah Dasar", sortOrder: 1, grades: [1, 2, 3, 4, 5, 6] },
  { name: "SMP", description: "Sekolah Menengah Pertama", sortOrder: 2, grades: [7, 8, 9] },
  { name: "SMA", description: "Sekolah Menengah Atas", sortOrder: 3, grades: [10, 11, 12] },
  { name: "SMK", description: "Sekolah Menengah Kejuruan", sortOrder: 4, grades: [10, 11, 12] },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) throw new Error("SEED_ADMIN_PASSWORD minimal 12 karakter wajib diatur.");

  const levels = new Map<string, { id: string }>();

  for (const definition of levelDefinitions) {
    const level = await prisma.educationLevel.upsert({
      where: { name: definition.name },
      update: { description: definition.description, sortOrder: definition.sortOrder },
      create: {
        name: definition.name,
        description: definition.description,
        sortOrder: definition.sortOrder,
      },
    });
    levels.set(definition.name, level);

    for (const grade of definition.grades) {
      await prisma.class.upsert({
        where: { educationLevelId_name: { educationLevelId: level.id, name: `Kelas ${grade}` } },
        update: { sortOrder: grade },
        create: { educationLevelId: level.id, name: `Kelas ${grade}`, sortOrder: grade },
      });
    }
  }

  const adminHash = await bcrypt.hash(adminPassword, 12);
  const admin=await prisma.user.upsert({
    where: { email: "admin@meraihimpian.local" },
    update: process.env.SEED_ROTATE_ADMIN==="true"?{passwordHash:adminHash}: {},
    create: {
      name: "Administrator Meraih Impian",
      email: "admin@meraihimpian.local",
      passwordHash: adminHash,
      role: UserRole.ADMIN,
    },
  });

  if(process.env.SEED_ROTATE_ADMIN==="true")await prisma.authSession.deleteMany({where:{userId:admin.id}});
  if(process.env.SEED_DEMO_DATA!=="true")return;
  const sd = levels.get("SD")!;
  const sdClass = await prisma.class.findUniqueOrThrow({
    where: { educationLevelId_name: { educationLevelId: sd.id, name: "Kelas 4" } },
  });
  const subject = await prisma.subject.upsert({
    where: { educationLevelId_classId_name: { educationLevelId: sd.id, classId: sdClass.id, name: "Matematika" } },
    update: { description: "Latihan konsep matematika dasar untuk kelas 4 SD." },
    create: {
      name: "Matematika",
      description: "Latihan konsep matematika dasar untuk kelas 4 SD.",
      educationLevelId: sd.id,
      classId: sdClass.id,
    },
  });

  const topic = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: subject.id, name: "Operasi Hitung Bilangan" } },
    update: { description: "Penjumlahan dan pengurangan bilangan bulat." },
    create: {
      subjectId: subject.id,
      name: "Operasi Hitung Bilangan",
      description: "Penjumlahan dan pengurangan bilangan bulat.",
    },
  });

  const questions = [
    {
      code: "MTK-SD4-001",
      content: "Hasil dari 125 + 37 adalah ...",
      correctAnswer: "B",
      explanation: "125 + 37 = 162.",
      options: [
        ["A", "152"],
        ["B", "162"],
        ["C", "172"],
        ["D", "182"],
      ],
    },
    {
      code: "MTK-SD4-002",
      content: "Hasil dari 300 - 128 adalah ...",
      correctAnswer: "C",
      explanation: "300 - 128 = 172.",
      options: [
        ["A", "162"],
        ["B", "168"],
        ["C", "172"],
        ["D", "182"],
      ],
    },
    {
      code: "MTK-SD4-003",
      content: "Nilai tempat angka 5 pada bilangan 2.543 adalah ...",
      correctAnswer: "A",
      explanation: "Angka 5 berada pada posisi ratusan, sehingga nilainya 500.",
      options: [
        ["A", "500"],
        ["B", "50"],
        ["C", "5"],
        ["D", "5.000"],
      ],
    },
  ];

  const questionIds: string[] = [];
  for (const item of questions) {
    const question = await prisma.question.upsert({
      where: { code: item.code },
      update: {
        content: item.content,
        correctAnswer: item.correctAnswer,
        explanation: item.explanation,
        difficulty: 1,
        status: QuestionStatus.PUBLISHED,
        subjectId: subject.id,
        topicId: topic.id,
        educationLevelId: sd.id,
        classId: sdClass.id,
      },
      create: {
        code: item.code,
        content: item.content,
        correctAnswer: item.correctAnswer,
        explanation: item.explanation,
        difficulty: 1,
        status: QuestionStatus.PUBLISHED,
        subjectId: subject.id,
        topicId: topic.id,
        educationLevelId: sd.id,
        classId: sdClass.id,
      },
    });
    questionIds.push(question.id);

    await prisma.questionOption.deleteMany({ where: { questionId: question.id } });
    await prisma.questionOption.createMany({
      data: item.options.map(([label, content], optionIndex) => ({
        questionId: question.id,
        label,
        content,
        isCorrect: label === item.correctAnswer,
        sortOrder: optionIndex + 1,
      })),
    });
  }

  const quiz = await prisma.quiz.upsert({
    where: { slug: "latihan-operasi-hitung-kelas-4" },
    update: {
      title: "Latihan Operasi Hitung Kelas 4",
      description: "Paket latihan berisi tiga soal operasi hitung dasar.",
      subjectId: subject.id,
      topicId: topic.id,
      durationMinutes: 15,
      passingScore: 70,
      status: QuizStatus.PUBLISHED,
    },
    create: {
      title: "Latihan Operasi Hitung Kelas 4",
      slug: "latihan-operasi-hitung-kelas-4",
      description: "Paket latihan berisi tiga soal operasi hitung dasar.",
      subjectId: subject.id,
      topicId: topic.id,
      durationMinutes: 15,
      passingScore: 70,
      status: QuizStatus.PUBLISHED,
    },
  });

  await prisma.quizQuestion.deleteMany({ where: { quizId: quiz.id } });
  await prisma.quizQuestion.createMany({
    data: questionIds.map((questionId, index) => ({ quizId: quiz.id, questionId, sortOrder: index + 1 })),
  });
}

main()
  .then(() => console.log("Seed database berhasil dijalankan."))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());

