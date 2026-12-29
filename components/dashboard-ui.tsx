import Link from "next/link";

export function DashboardHeading({title,description,actions}:{title:string;description?:string;actions?:React.ReactNode}){
  return <header className="dashboard-heading"><div className="min-w-0"><h1>{title}</h1>{description&&<p>{description}</p>}</div>{actions&&<div className="flex flex-wrap items-center gap-2">{actions}</div>}</header>;
}

type Metric = {label:string;value:number|string;detail?:string;icon:string;href?:string};
export function MetricGrid({items,label}:{items:Metric[];label:string}){
  return <section aria-label={label} className="dashboard-metrics">
    {items.map(item=>{
      const contents=<><div className="dashboard-metric-header"><span>{item.label}</span><i aria-hidden="true" className={`fa-solid ${item.icon}`}/></div><strong>{typeof item.value==="number"?item.value.toLocaleString("id-ID"):item.value}</strong>{item.detail&&<p>{item.detail}</p>}</>;
      return item.href?<Link key={item.label} href={item.href} className="dashboard-metric dashboard-metric-link">{contents}</Link>:<article key={item.label} className="dashboard-metric">{contents}</article>;
    })}
  </section>;
}
export function DashboardPanel({title,description,action,children,className=""}:{title:string;description?:string;action?:React.ReactNode;children:React.ReactNode;className?:string}){
  return <section className={`dashboard-panel ${className}`}><div className="dashboard-panel-header"><div className="min-w-0"><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>{children}</section>;
}
export function DashboardEmpty({title,description,action}:{title:string;description?:string;action?:React.ReactNode}){
  return <div className="dashboard-empty"><strong>{title}</strong>{description&&<p>{description}</p>}{action}</div>;
}
export function ActivityChart({items}:{items:{label:string;count:number}[]}){
  const max=Math.max(1,...items.map(item=>item.count));
  return <div role="img" aria-label={items.map(item=>`${item.label}: ${item.count} latihan selesai`).join(", ")} className="dashboard-chart">
    <div className="dashboard-chart-grid" aria-hidden="true">{items.map((item,i)=><div className="dashboard-chart-col" key={i}><span>{item.count}</span><div className={`dashboard-chart-bar ${item.count?"has-value":""}`} style={{height:`${Math.max(3,item.count/max*105)}px`}}/><small>{item.label}</small></div>)}</div>
  </div>;
}
