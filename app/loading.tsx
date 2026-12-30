import {Spinner} from "@/components/loading-indicator";

export default function Loading(){
 return <div className="dashboard-page mi-page-loading" role="status" aria-label="Memuat halaman">
  <div className="mi-loading-heading" aria-hidden="true"><div className="mi-skeleton mi-skeleton-title"/><div className="mi-skeleton mi-skeleton-caption"/></div>
  <div className="mi-loading-message"><Spinner/> Memuat halaman…</div>
  <div aria-hidden="true" className="mi-loading-cards">{[0,1,2].map(i=><div key={i} className="mi-skeleton-panel"><div className="mi-skeleton mi-skeleton-caption"/><div className="mi-skeleton mi-skeleton-value"/></div>)}</div>
  <div className="mi-skeleton-panel mi-loading-body" aria-hidden="true">{[0,1,2,3].map(i=><div key={i} className="mi-skeleton mi-skeleton-row"/>)}</div>
 </div>;
}
