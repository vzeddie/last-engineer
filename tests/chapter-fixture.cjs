// Use the built solver (including deck extensions), then the same rule files
// as the standalone voyage without loading the browser controller.
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
module.exports=function chapterFixture(html) {
  const context=vm.createContext({module:{},structuredClone});
  vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
  for(const file of ['modules.js','service.js','stores.js','port.js','model.js'])
    vm.runInContext(readFileSync(resolve(__dirname,'../chapter',file),'utf8'),context,{filename:file});
  return vm.runInContext('({base:module.exports,model:createChapter(module.exports),createChapter,createService,shipAssemblies})',context);
};
