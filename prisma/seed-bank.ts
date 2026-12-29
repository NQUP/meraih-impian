import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const prisma=new PrismaClient();
type Exercise={content:string;answer:number;distractors:number[];explanation:string};
const sets:{level:string;grade:number;subject:string;topic:string;build:(i:number)=>Exercise}[]=[
 {level:"SD",grade:4,subject:"Matematika",topic:"Penjumlahan dan pengurangan",build:i=>{const a=120+i*13,b=24+i*3,c=45+i*2;return{content:`Perpustakaan memiliki ${a} buku. Sebanyak ${b} buku dipinjam lalu ${c} buku dikembalikan. Berapa buku yang tersedia?`,answer:a-b+c,distractors:[a+b+c,a-b-c,a+c],explanation:`${a} − ${b} + ${c} = ${a-b+c} buku.`}}},
 {level:"SD",grade:5,subject:"Matematika",topic:"Pecahan",build:i=>{const a=3+i,b=4;return{content:`Ada ${a*b} kelereng. Satu perempat bagian diberikan kepada teman. Berapa kelereng yang diberikan?`,answer:a,distractors:[a*b,a+4,a*3],explanation:`Seperempat dari ${a*b} adalah ${a*b} ÷ 4 = ${a}.`}}},
 {level:"SD",grade:6,subject:"Matematika",topic:"Luas persegi panjang",build:i=>{const a=8+i,b=4+i*2;return{content:`Kebun berbentuk persegi panjang dengan panjang ${a} m dan lebar ${b} m. Berapa luasnya dalam m²?`,answer:a*b,distractors:[a+b,2*(a+b),a*b+5],explanation:`Luas = panjang × lebar = ${a} × ${b} = ${a*b} m².`}}},
 {level:"SMP",grade:7,subject:"Matematika",topic:"Persamaan linear satu variabel",build:i=>{const a=i+2,b=i+7,x=i+3;return{content:`Tentukan nilai x yang memenuhi ${a}x + ${b} = ${a*x+b}.`,answer:x,distractors:[x+1,x-2,x+a],explanation:`${a}x = ${a*x+b} − ${b} = ${a*x}. Maka x = ${x}.`}}},
 {level:"SMP",grade:8,subject:"Matematika",topic:"Fungsi linear",build:i=>{const a=i+2,b=i+6,x=i+5;return{content:`Jika f(x) = ${a}x − ${b}, hitung f(${x}).`,answer:a*x-b,distractors:[a*x+b,a*x,a+b+x],explanation:`Substitusi x = ${x}: f(${x}) = ${a*x} − ${b} = ${a*x-b}.`}}},
 {level:"SMP",grade:9,subject:"Matematika",topic:"Persentase",build:i=>{const price=(i+4)*10000,discount=10+i*5; const amount=price*discount/100;return{content:`Sebuah barang seharga Rp${price.toLocaleString("id-ID")} mendapat diskon ${discount}%. Berapa harga setelah diskon dalam rupiah?`,answer:price-amount,distractors:[amount,price+amount,price],explanation:`Diskon = ${discount}% × ${price} = ${amount}. Harga akhir = ${price-amount}.`}}},
 {level:"SMA",grade:10,subject:"Matematika",topic:"Persamaan kuadrat",build:i=>{const r=i+2,s=i+4;return{content:`Akar-akar persamaan x² − ${r+s}x + ${r*s} = 0 adalah r dan s. Berapa akar yang lebih besar?`,answer:s,distractors:[r,r+s,r*s],explanation:`Faktorkan menjadi (x − ${r})(x − ${s}) = 0. Akar terbesar = ${s}.`}}},
 {level:"SMA",grade:11,subject:"Matematika",topic:"Barisan aritmetika",build:i=>{const a=i+3,d=i+2,n=i+5;return{content:`Suku pertama suatu barisan aritmetika adalah ${a}, beda ${d}. Tentukan suku ke-${n}.`,answer:a+(n-1)*d,distractors:[a+n*d,a+(n-2)*d,(n-1)*d],explanation:`Uₙ = a + (n − 1)d = ${a} + (${n} − 1) × ${d} = ${a+(n-1)*d}.`}}},
 {level:"SMA",grade:12,subject:"Matematika",topic:"Statistika",build:i=>{const a=i+10;return{content:`Data nilai: ${a}, ${a+2}, ${a+4}, ${a+6}, ${a+8}. Berapa rata-ratanya?`,answer:a+4,distractors:[a+2,a+6,a+8],explanation:`Jumlah kelima data = ${5*(a+4)}, dibagi 5 menjadi ${a+4}.`}}},
 {level:"SMK",grade:10,subject:"Matematika",topic:"Perbandingan kebutuhan bahan",build:i=>{const batches=i+2,material=3+i;return{content:`Untuk membuat satu rak diperlukan ${material} meter bahan. Berapa meter bahan untuk ${batches} rak dengan ukuran sama?`,answer:batches*material,distractors:[batches+material,(batches+1)*material,(batches-1)*material],explanation:`Kebutuhan = jumlah rak × bahan per rak = ${batches} × ${material} = ${batches*material} meter.`}}},
 {level:"SMK",grade:11,subject:"Matematika",topic:"Biaya produksi",build:i=>{const n=12+i,unit=3000+i*500,fixed=25000;return{content:`Produksi ${n} barang membutuhkan biaya tetap Rp25.000 dan biaya variabel Rp${unit.toLocaleString("id-ID")} per barang. Berapa total biaya dalam rupiah?`,answer:fixed+n*unit,distractors:[n*unit,fixed+unit,fixed+n*(unit+500)],explanation:`Biaya total = biaya tetap + jumlah × biaya satuan = ${fixed} + ${n} × ${unit} = ${fixed+n*unit}.`}}},
 {level:"SMK",grade:12,subject:"Matematika",topic:"Produktivitas kerja",build:i=>{const hours=3+i,rate=8+i;return{content:`Sebuah mesin menghasilkan ${rate} komponen per jam dengan laju tetap. Berapa komponen dihasilkan selama ${hours} jam?`,answer:hours*rate,distractors:[hours+rate,(hours+1)*rate,(hours-1)*rate],explanation:`Hasil = waktu × laju produksi = ${hours} × ${rate} = ${hours*rate} komponen.`}}},
];
async function main(){
 if(process.env.SEED_REVIEW_BANK!=="true")throw new Error("Set SEED_REVIEW_BANK=true untuk mengisi 120 soal orisinal berstatus REVIEW.");
 let created=0;
 for(const [setIndex,set] of sets.entries()){
 const level=await prisma.educationLevel.findUniqueOrThrow({where:{name:set.level}});
 const cls=await prisma.class.findUniqueOrThrow({where:{educationLevelId_name:{educationLevelId:level.id,name:`Kelas ${set.grade}`}}});
 const subject=await prisma.subject.upsert({where:{educationLevelId_classId_name:{educationLevelId:level.id,classId:cls.id,name:set.subject}},update:{},create:{name:set.subject,educationLevelId:level.id,classId:cls.id}});
 const topic=await prisma.topic.upsert({where:{subjectId_name:{subjectId:subject.id,name:set.topic}},update:{},create:{name:set.topic,subjectId:subject.id}});
 for(let i=1;i<=10;i++){
  const question=set.build(i);const code=`MI-ORISINAL-${set.level}-${set.grade}-${String(setIndex+1).padStart(2,"0")}-${String(i).padStart(2,"0")}`;
  if(await prisma.question.findUnique({where:{code},select:{id:true}}))continue;
  const values=[...new Set([question.answer,...question.distractors])];while(values.length<4){let n=question.answer+values.length+1;while(values.includes(n))n++;values.push(n);}
  const rotation=i%4,options=[...values.slice(rotation),...values.slice(0,rotation)];const labels=["A","B","C","D"];
  await prisma.question.create({data:{code,content:question.content,explanation:question.explanation,educationLevelId:level.id,classId:cls.id,subjectId:subject.id,topicId:topic.id,difficulty:set.level==="SD"?1:2,status:"REVIEW",correctAnswer:labels[options.indexOf(question.answer)],options:{create:options.map((v,j)=>({label:labels[j],content:String(v),isCorrect:v===question.answer,sortOrder:j+1}))}}});
  created++;
 }
 }
 console.log(`${created} soal REVIEW ditambahkan. Periksa kesesuaian kurikulum dan pembahasan sebelum publikasi.`);
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
