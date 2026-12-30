import {LearningDirectory} from "@/components/learning-directory";
import {prisma} from "@/lib/prisma";
export default async function LevelsPage(){
 const levels=await prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"},include:{_count:{select:{classes:true,subjects:true}}}});
 return <LearningDirectory title="Jenjang pendidikan" description="Pilih jenjang untuk melihat kelas yang tersedia." back={{href:"/bank-soal",label:"Bank soal"}} items={levels.map(l=>({id:l.id,href:"/kelas?level="+l.id,title:l.name,label:l.description??undefined,detail:l._count.classes+" kelas · "+l._count.subjects+" mata pelajaran"}))}/>;
}
