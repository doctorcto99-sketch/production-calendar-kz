import javax.tools.*;
import com.sun.source.util.JavacTask;
import java.util.List;
class Parse {
 public static void main(String[] args)throws Exception{
  var javac=ToolProvider.getSystemJavaCompiler();
  var diags=new DiagnosticCollector<JavaFileObject>();
  try(var fm=javac.getStandardFileManager(diags,null,null)){
   var task=(JavacTask)javac.getTask(null,fm,diags,List.of("-source","8","-proc:none"),null,fm.getJavaFileObjects(args));
   task.parse();
   for(var d:diags.getDiagnostics())if(d.getKind()==Diagnostic.Kind.ERROR)throw new IllegalStateException(d.toString());
   System.out.println(args.length+" Play Java files parse PASS (syntax only)");
  }
 }
}
