const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const source=ts.createSourceFile('App.tsx',fs.readFileSync(path.join(__dirname,'../App.tsx'),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const pressables=[];
let styleObject;
function walk(node){
 if((ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node))&&node.tagName.getText(source)==='Pressable')pressables.push(node);
 if(ts.isVariableDeclaration(node)&&node.name.getText(source)==='styles'&&node.initializer&&ts.isCallExpression(node.initializer))styleObject=node.initializer.arguments[0];
 ts.forEachChild(node,walk);
}
walk(source);
function attr(node,name){return node.attributes.properties.find(p=>ts.isJsxAttribute(p)&&p.name.getText(source)===name)}
function prop(obj,name){return obj.properties.find(p=>ts.isPropertyAssignment(p)&&p.name.getText(source)===name)}
test('every native Pressable declares an accessibility role and label',()=>{
 assert.ok(pressables.length>=10);
 for(const node of pressables){
  assert.ok(attr(node,'accessibilityRole'),node.getText(source));
  assert.ok(attr(node,'accessibilityLabel'),node.getText(source));
 }
});
test('catalog chips, filter reset and dismissable notices have 48 dp minimum touch height',()=>{
 assert.ok(styleObject&&ts.isObjectLiteralExpression(styleObject));
 for(const name of ['chip','clearFilters','notice']){
  const style=prop(styleObject,name).initializer;
  assert.ok(Number(prop(style,'minHeight').initializer.getText(source))>=48,name);
 }
 for(const name of ['chip','clearFilters']){
  const style=prop(styleObject,name).initializer;
  assert.ok(Number(prop(style,'minWidth').initializer.getText(source))>=48,name);
 }
 for(const id of ['catalog-clear-filters','web-dismiss-notice']){
  const control=pressables.find(n=>attr(n,'testID')?.initializer?.text===id);
  assert.ok(control,id);
  assert.ok(attr(control,'style'),id);
 }
});
