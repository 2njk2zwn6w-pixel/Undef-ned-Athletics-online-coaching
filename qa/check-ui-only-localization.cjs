/* Compare DB/storage calls and persisted form keys against the phase-2 source.
   This reads source only; it never connects to a database or executes application code. */
const ts=require("typescript"),fs=require("node:fs"),cp=require("node:child_process"),assert=require("node:assert/strict");
const baseline=process.argv[2];
assert.match(baseline,/^[a-f0-9]{40}$/);
const folder="app/dashboard/v2/";
let modules=0,dbCalls=0,formFields=0;
function extract(file,content){
 const s=ts.createSourceFile(file,content,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),db=[],fields=[];
 assert.equal(s.parseDiagnostics.length,0,file+" parse");
 function walk(n){
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&/^(from|rpc|insert|update|upsert|delete|upload|remove|createSignedUrl)$/.test(n.expression.name.text))db.push(n.getText(s));
  if(ts.isJsxAttribute(n)&&/^(name|value|checked|id|key)$/.test(n.name.getText(s)))fields.push(n.getText(s));
  ts.forEachChild(n,walk);
 }
 walk(s);return {db,fields};
}
for(const name of fs.readdirSync(folder).filter(n=>n.endsWith(".tsx")&&!["workspace.tsx","exercise-3d.tsx","command-core.tsx","icons.tsx"].includes(n))){
 const path=folder+name;
 let previous;
 try{previous=cp.execFileSync("git",["show",baseline+":"+path],{encoding:"utf8",maxBuffer:16*1024*1024});}catch{continue;}
 const before=extract(path,previous),after=extract(path,fs.readFileSync(path,"utf8"));
 assert.deepEqual(after.db,before.db,path+" DB/storage operations changed");
 assert.deepEqual(after.fields,before.fields,path+" form values/keys changed");
 dbCalls+=before.db.length;formFields+=before.fields.length;modules++;
}
assert.ok(modules>=27&&dbCalls>=175&&formFields>100,"incomplete audit");
console.log("PASS",modules,"modules,",dbCalls,"unchanged DB/storage operations,",formFields,"unchanged form identifiers/values");
