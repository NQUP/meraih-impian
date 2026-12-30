import {test} from "node:test";
import assert from "node:assert/strict";
import {parseWorkspaceTheme,workspaceThemeCookie} from "../lib/workspace-theme";
test("workspace theme has a soft default and accepts only supported values",()=>{
 assert.equal(parseWorkspaceTheme(undefined),"soft");
 assert.equal(parseWorkspaceTheme("dark"),"dark");
 assert.equal(parseWorkspaceTheme("invalid"),"soft");
});
test("workspace theme cookie is persistent and uses Secure on HTTPS",()=>{
 assert.equal(workspaceThemeCookie("dark",true),"mi_workspace_theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
 assert.equal(workspaceThemeCookie("soft",false),"mi_workspace_theme=soft; Path=/; Max-Age=31536000; SameSite=Lax");
});
