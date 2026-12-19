import com.wizlawz.excelsior.NoiseGate;
import java.util.Random;
public class NoiseGateTest {
  static final int SR=16000, F=1600; static Random r=new Random(376);
  static short[] noise(double amp){short[] s=new short[F];for(int i=0;i<F;i++)s[i]=(short)Math.max(-32768,Math.min(32767,r.nextGaussian()*amp));return s;}
  static short[] hum(double amp,int k){short[] s=new short[F];for(int i=0;i<F;i++){double t=(k*F+i)/(double)SR;s[i]=(short)(amp*Math.sin(2*Math.PI*60*t)+amp*0.5*Math.sin(2*Math.PI*120*t));}return s;}
  static short[] speech(double amp,int k,short[] bed){short[] s=new short[F];for(int i=0;i<F;i++){double t=(k*F+i)/(double)SR;double f0=180+20*Math.sin(2*Math.PI*1.3*t);double env=0.55+0.45*Math.sin(2*Math.PI*4*t);double v=0;for(int h=1;h<=8;h++)v+=Math.sin(2*Math.PI*f0*h*t)/h;s[i]=(short)Math.max(-32768,Math.min(32767,amp*env*v+(bed!=null?bed[i]:0)));}return s;}
  interface Gen{short[] f(int k);}
  static int run(NoiseGate g,int frames,Gen gen,boolean play){int open=0;for(int k=0;k<frames;k++)if(g.process(gen.f(k),F,play))open++;return open;}
  static int fails=0; static void check(String n,boolean ok,String d){System.out.println((ok?"PASS ":"FAIL ")+n+"  "+d);if(!ok)fails++;}
  public static void main(String[] a){
    NoiseGate g=new NoiseGate();g.setSensitivity(5);
    int o=run(g,50,k->noise(900),false); check("fan/hiss room (5 s white noise) mostly gated",o<=3,"open frames "+o+"/50, floor "+(int)g.getFloor());
    int o2=run(g,50,k->hum(2500,k),false); check("mains hum 60/120 Hz gated",o2<=3,"open "+o2+"/50");
    int o3=run(g,30,k->speech(5000,k,noise(900)),false); check("voice over fan passes",o3>=25,"open "+o3+"/30");
    int o4=run(g,30,k->noise(900),false); check("gate closes after voice (hang 600 ms)",o4<=7,"open "+o4+"/30");
    NoiseGate q=new NoiseGate();q.setSensitivity(5);run(q,20,k->noise(300),false);
    int o5=run(q,30,k->speech(700,k,noise(300)),true); check("faint echo of her own voice cannot interrupt",o5==0,"open "+o5+"/30");
    int first=-1;for(int k=0;k<30;k++){if(q.process(speech(9000,k,noise(300)),F,true)){first=k;break;}} check("real voice over her can interrupt within 500 ms",first>=0&&first<=4,"gate opened at frame "+first+" (100 ms frames)");
    NoiseGate lo=new NoiseGate();lo.setSensitivity(1);NoiseGate hi=new NoiseGate();hi.setSensitivity(10);
    run(lo,20,k->noise(300),false);run(hi,20,k->noise(300),false);
    int ol=run(lo,30,k->speech(1500,k,noise(300)),false),oh=run(hi,30,k->speech(1500,k,noise(300)),false);
    check("sensitivity knob orders (soft voice: s10 passes more than s1)",oh>ol,"s1 open "+ol+", s10 open "+oh);
    System.out.println(fails==0?"ALL NOISEGATE TESTS PASS":"FAILURES: "+fails);System.exit(fails);
  }}
