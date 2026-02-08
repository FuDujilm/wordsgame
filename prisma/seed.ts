import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding started...");
  // Clear existing
  try {
    await prisma.word.deleteMany({})
    console.log("Deleted existing words");
  } catch (e) {
    console.log("No table found or error clearing, skipping delete", e)
  }

  const words = [
    { english: 'Apple', chinese: '苹果', level: '1' },
    { english: 'Banana', chinese: '香蕉', level: '1' },
    { english: 'Cat', chinese: '猫', level: '1' },
    { english: 'Dog', chinese: '狗', level: '1' },
    { english: 'Elephant', chinese: '大象', level: '1' },
    { english: 'Fish', chinese: '鱼', level: '1' },
    { english: 'Grape', chinese: '葡萄', level: '1' },
    { english: 'Horse', chinese: '马', level: '1' },
    { english: 'Ice', chinese: '冰', level: '1' },
    
    { english: 'Jump', chinese: '跳', level: '2' },
    { english: 'Kite', chinese: '风筝', level: '2' },
    { english: 'Lion', chinese: '狮子', level: '2' },
    { english: 'Monkey', chinese: '猴子', level: '2' },
    { english: 'Nest', chinese: '鸟巢', level: '2' },
    { english: 'Orange', chinese: '橙子', level: '2' },
    { english: 'Pig', chinese: '猪', level: '2' },
    { english: 'Queen', chinese: '女王', level: '2' },
    { english: 'Rabbit', chinese: '兔子', level: '2' },
  ];

  console.log(`Start seeding words...`)
  for (const w of words) {
    const word = await prisma.word.create({
      data: w,
    })
    console.log(`Created word with id: ${word.id}`)
  }
  console.log(`Seeding finished.`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
