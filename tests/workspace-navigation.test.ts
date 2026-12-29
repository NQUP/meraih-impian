import { test } from "node:test";
import assert from "node:assert/strict";
import { activeWorkspaceLink, workspaceRoute, workspace, isGroup } from "../lib/workspace-navigation";

test("Role navigation selects nested routes and legacy admin tabs",()=>{
  assert.equal(activeWorkspaceLink("ADMIN","/admin")?.href,"/admin");
  assert.equal(activeWorkspaceLink("ADMIN","/admin/soal/baru")?.href,"/admin/soal");
  assert.equal(activeWorkspaceLink("ADMIN","/admin","users")?.href,"/admin/pengguna");
  assert.equal(activeWorkspaceLink("ADMIN","/admin/tambah")?.href,"/admin/master");
  assert.equal(activeWorkspaceLink("ADMIN","/admin/laporan-soal")?.href,"/admin/laporan-soal");
  assert.equal(activeWorkspaceLink("TEACHER","/guru/impor")?.href,"/guru/impor");
  assert.equal(activeWorkspaceLink("STUDENT","/hasil/abc")?.href,"/hasil");
  assert.equal(activeWorkspaceLink("STUDENT","/latihan/contoh")?.href,"/bank-soal");
});
test("Workspace profile works for every role without listing profile in the sidebar",()=>{
  for(const role of ["ADMIN","TEACHER","STUDENT"] as const){
    assert(workspaceRoute(role,"/profil"));
    assert(!workspaceRoute(role,"/"));
    const routes=workspace[role].navigation.flatMap(entry=>isGroup(entry)?entry.children:[entry]).map(item=>item.href);
    assert(!routes.includes("/profil"));
    assert.equal(new Set(routes).size,routes.length);
  }
  assert(!workspaceRoute("STUDENT","/admin"));
  assert(!workspaceRoute("TEACHER","/guru-other"));
  assert(!workspaceRoute("ADMIN","/admin-old"));
});
