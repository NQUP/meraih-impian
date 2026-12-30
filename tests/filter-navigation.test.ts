import {test} from "node:test";
import assert from "node:assert/strict";
import {filterDestination} from "../lib/filter-navigation";

test("filters replace old query and preserve repeated checkbox values",()=>{
 assert.equal(filterDestination("https://example.test/bank-soal?page=6&q=old","",[["q","Pecahan & desimal"],["difficulty","1"],["difficulty","3"]]),"/bank-soal?q=Pecahan+%26+desimal&difficulty=1&difficulty=3");
});
test("search can navigate to a same-origin destination, but not an external one",()=>{
 assert.equal(filterDestination("https://example.test/","/bank-soal",[["q","Matematika"]]),"/bank-soal?q=Matematika");
 assert.equal(filterDestination("https://example.test/admin/master?tab=class","",[["tab","subject"]]),"/admin/master?tab=subject");
 assert.equal(filterDestination("https://example.test/","https://other.test/path",[]),null);
});
