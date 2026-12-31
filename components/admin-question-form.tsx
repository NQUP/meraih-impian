"use client";
import Link from "next/link";
import {MutationForm} from "./mutation-form";
import {createQuestionAction,updateQuestionAction} from "@/app/actions";
import {QuestionAnswerFields} from "./question-answer-fields";
import {VisualMathEditor} from "./visual-math-editor";
import {QuestionImageField} from "./question-image-field";
import {AdminQuestionMetadata} from "./admin-question-metadata";
import {SubmitButton} from "./submit-button";
import {QuestionDraftFrame} from "./question-draft-frame";
import {draftKey} from "@/lib/question-draft";
import type {QuestionDraft} from "./teacher-question-editor";
type Master={levels:{id:string;name:string}[];classes:{id:string;name:string;educationLevelId:string}[];subjects:{id:string;name:string;educationLevelId:string;classId:string|null}[];topics:{id:string;name:string;subjectId:string}[]};
export function AdminQuestionForm({initial,master,userId}:{initial:QuestionDraft;master:Master;userId:string}){
 const {levels,classes,subjects,topics}=master,existing=Boolean(initial.id);
 return <QuestionDraftFrame storageKey={draftKey("ADMIN",userId,initial.id,initial.version)} render={values=>{const d={...initial,...values,questionType:(["SINGLE_CHOICE","MULTIPLE_CHOICE","TRUE_FALSE","SHORT_ANSWER"].includes(values.questionType??"")?values.questionType:initial.questionType) as QuestionDraft["questionType"]};return    <MutationForm  action={existing?updateQuestionAction:createQuestionAction} className="space-y-5">
    {existing&&<><input type="hidden" name="id" value={initial.id}/><input type="hidden" name="version" value={initial.version}/></>}
    <div className="form-grid">
     {existing&&<div className="field"><span>Kode soal</span><strong>{initial.code}</strong></div>}
     <label className="field"><span>Kesulitan</span><select name="difficulty" className="form-select" defaultValue={d.difficulty}><option value="1">Mudah</option><option value="2">Sedang</option><option value="3">Sulit</option></select></label>
     <AdminQuestionMetadata levels={levels} classes={classes} subjects={subjects} topics={topics} initial={d}/>
     <label className="field"><span>Semester</span><select className="form-select" name="semester" defaultValue={d.semester}><option value="">Umum</option><option>1</option><option>2</option></select></label>
     <label className="field"><span>Kurikulum (opsional)</span><input name="curriculum" className="form-control" defaultValue={d.curriculum} maxLength={80}/></label>
    </div>
    <section className="border-t pt-4"><h3 className="mb-3 font-semibold">Pertanyaan dan jawaban</h3><div className="mb-3"><VisualMathEditor name="content" label="Isi pertanyaan" initialValue={d.content} required minLength={10} maxLength={10000}/></div>
     <div className="form-grid"><QuestionImageField initial={d.imageUrl??""}/><QuestionAnswerFields initialType={d.questionType} initialKey={d.correctAnswer} initialOptions={[{label:"A",content:d.optionA},{label:"B",content:d.optionB},{label:"C",content:d.optionC},{label:"D",content:d.optionD},{label:"E",content:d.optionE}]}/><div className="field-wide"><VisualMathEditor name="explanation" label="Pembahasan" initialValue={d.explanation} required minLength={3}/></div></div>
    </section>
    <section className="border-t pt-4"><label className="field max-w-sm"><span>Status publikasi</span><select name="status" className="form-select" defaultValue={d.status}><option value="DRAFT">Draf</option><option value="PUBLISHED">Terbit</option></select><small className="text-slate-500">Hanya soal berstatus Terbit yang dapat digunakan siswa.</small></label></section><div className="mi-form-actions"><SubmitButton>Simpan soal</SubmitButton><Link href="/admin/soal" className="btn btn-outline-secondary">Batal</Link></div>
   </MutationForm>;}}/>;
}
