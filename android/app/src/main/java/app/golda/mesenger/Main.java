package app.golda.mesenger;

import android.Manifest;
import android.app.*;
import android.app.DownloadManager;
import android.net.Uri;
import android.os.Environment;
import android.content.*;
import android.os.*;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.widget.*;
import android.database.Cursor;
import android.provider.OpenableColumns;
import org.json.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;

public class Main extends Activity {
    static class ApiException extends Exception { ApiException(String m){super(m);} }
    static volatile boolean fg;
    static final String KEY="sb_publishable_crUm-uK9Hs0o_xgD5eVdyg_TaOgO3lH";
    static final String DIRECT="https://zuxvcqdttptahwinlnpz.supabase.co";
    static final String[] PROXIES={"https://d5dgkfm514j6f8gd2fsi.g2n58e0c.apigw.yandexcloud.net","https://qwen-8-na41ghp7kcc8.levshlapa919-a11y.deno.net","https://golda-api.levshlapa919.workers.dev"};
    static final int BG=Color.rgb(5,11,7), PANEL=Color.rgb(13,25,17), GREEN=Color.rgb(61,255,133), MUTED=Color.rgb(145,164,150);
    static final int PICK_FILE=741;
    LinearLayout root, body, header; EditText email,pass,username,composer; ScrollView scroll,msgScroll;
    String token="",uid="",base=DIRECT,chatId=null; JSONObject me; JSONArray chats=new JSONArray(), messages=new JSONArray();
    Handler handler=new Handler(Looper.getMainLooper()); boolean register=false, phoneMode=false, busy=false;
    Runnable poll=()->{if(!token.isEmpty()&&!busy){if(chatId==null)loadChats();else loadMessages(chatId);}handler.postDelayed(this.poll,10000);};

    @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().setStatusBarColor(BG);getWindow().setNavigationBarColor(BG);getWindow().getDecorView().setSystemUiVisibility(0);getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1);
        android.content.SharedPreferences p=getSharedPreferences("golda",MODE_PRIVATE);token=p.getString("tok","");uid=p.getString("uid","");base=p.getString("base",DIRECT);if(!p.getString("key","").isEmpty()){} 
        if(token.isEmpty()||token.split("\\.").length!=3){clearSession();showAuth();}else loadMe();checkUpdate();
    }
    @Override protected void onResume(){super.onResume();fg=true;handler.postDelayed(poll,10000);}
    @Override protected void onPause(){fg=false;handler.removeCallbacks(poll);super.onPause();}
    @Override public void onBackPressed(){if(chatId!=null){chatId=null;showChats();}else super.onBackPressed();}
    void startNotif(){try{Intent s=new Intent(this,Notif.class);if(Build.VERSION.SDK_INT>=26)startForegroundService(s);else startService(s);}catch(Exception ignored){}}
    void saveSession(String t,String u,String refresh,String b){token=t;uid=u;base=b;getSharedPreferences("golda",MODE_PRIVATE).edit().putString("tok",t).putString("uid",u).putString("base",b).putString("key",KEY).putString("refresh",refresh==null?"":refresh).putString("last","").apply();startNotif();}
    void clearSession(){token="";uid="";chatId=null;getSharedPreferences("golda",MODE_PRIVATE).edit().clear().apply();stopService(new Intent(this,Notif.class));}
    interface BgTask { void run() throws Exception; }
    void runBg(BgTask r){busy=true;new Thread(()->{try{r.run();}catch(Exception e){runOnUiThread(()->toast(msg(e)));}finally{busy=false;}},"native-api").start();}
    String msg(Exception e){String s=e.getMessage()==null?"Ошибка соединения":e.getMessage();if(s.contains("Invalid login credentials"))return "Неверная почта или пароль";if(s.contains("User already registered"))return "Эта почта уже зарегистрирована";if(s.contains("duplicate key"))return "Этот юзернейм уже занят";return s;}
    JSONObject request(String path,String method,JSONObject data,boolean auth)throws Exception{
        Exception last=null;String[] hosts=new String[]{base,DIRECT,PROXIES[0],PROXIES[1],PROXIES[2]};
        for(String host:hosts){if(host==null||host.isEmpty())continue;HttpURLConnection c=null;try{
            URL u=new URL(host.replaceAll("/+$","")+"/"+path.replaceAll("^/+",""));c=(HttpURLConnection)u.openConnection();c.setRequestMethod(method);c.setConnectTimeout(9000);c.setReadTimeout(12000);c.setRequestProperty("apikey",KEY);c.setRequestProperty("Content-Type","application/json");c.setRequestProperty("Accept","application/json");if("POST".equals(method)||"PATCH".equals(method))c.setRequestProperty("Prefer","return=representation");
            if(auth&&!token.isEmpty())c.setRequestProperty("Authorization","Bearer "+token);
            if(data!=null){c.setDoOutput(true);try(OutputStream o=c.getOutputStream()){o.write(data.toString().getBytes(StandardCharsets.UTF_8));}}
            int code=c.getResponseCode();InputStream in=code>=200&&code<300?c.getInputStream():c.getErrorStream();ByteArrayOutputStream out=new ByteArrayOutputStream();if(in!=null){byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}String text=out.toString("UTF-8");
            if(code==401&&auth&&!path.startsWith("auth/v1/token")){
                String refresh=getSharedPreferences("golda",MODE_PRIVATE).getString("refresh","");
                if(!refresh.isEmpty()){
                    JSONObject rr=request("auth/v1/token?grant_type=refresh_token","POST",new JSONObject().put("refresh_token",refresh),false);
                    String nt=rr.optString("access_token");if(!nt.isEmpty()){saveSession(nt,uid,rr.optString("refresh_token",refresh),base);return request(path,method,data,true);}
                }
            }
            if(code>=400&&code<500)throw new ApiException(text.isEmpty()?"HTTP "+code:text);
            if(code>=500)throw new Exception(text.isEmpty()?"HTTP "+code:text);
            if(text.isEmpty())return new JSONObject();String trimmed=text.trim();if(trimmed.startsWith("["))return new JSONObject().put("array",new JSONArray(trimmed));if(trimmed.startsWith("{"))return new JSONObject(trimmed);if("true".equals(trimmed))return new JSONObject().put("ok",true).put("value",true);if("false".equals(trimmed))return new JSONObject().put("ok",false).put("value",false);return new JSONObject().put("value",trimmed);
        }catch(ApiException e){throw e;}catch(Exception e){last=e;}finally{if(c!=null)c.disconnect();}}
        throw last==null?new Exception("Нет соединения с сервером"):last;
    }
    JSONArray array(String path)throws Exception{JSONObject r=request(path,"GET",null,true);return r.optJSONArray("array")==null?new JSONArray():r.optJSONArray("array");}
    String enc(String s){try{return URLEncoder.encode(s,"UTF-8");}catch(Exception e){return s;}}

    void checkUpdate(){
        new Thread(()->{HttpURLConnection c=null;try{
            c=(HttpURLConnection)new URL("https://api.github.com/repos/levshlapa919-a11y/QWEN-8/releases/tags/apk-latest").openConnection();
            c.setConnectTimeout(7000);c.setReadTimeout(7000);c.setRequestProperty("Accept","application/vnd.github+json");
            if(c.getResponseCode()!=200)return;
            ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){byte[] b=new byte[2048];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}
            JSONObject rel=new JSONObject(out.toString("UTF-8"));String notes=rel.optString("body","");Matcher m=Pattern.compile("BUILD_NUMBER=(\\d+)").matcher(notes);
            if(!m.find())return;int remote=Integer.parseInt(m.group(1));int current=getPackageManager().getPackageInfo(getPackageName(),0).versionCode;if(remote<=current)return;
            JSONArray assets=rel.optJSONArray("assets");if(assets==null||assets.length()==0)return;String url=assets.getJSONObject(0).optString("browser_download_url","");
            if(url.isEmpty())return;runOnUiThread(()->new AlertDialog.Builder(this).setTitle("Доступно обновление YZITK").setMessage("Новая версия 4.0."+remote+". Скачать и установить?").setNegativeButton("Позже",null).setPositiveButton("Обновить",(d,w)->downloadUpdate(url)).show());
        }catch(Exception ignored){}finally{if(c!=null)c.disconnect();}},"native-update-check").start();
    }
    void downloadUpdate(String url){
        try{DownloadManager.Request q=new DownloadManager.Request(Uri.parse(url));q.setTitle("Обновление YZITK");q.setDescription("Загрузка новой версии приложения");q.setMimeType("application/vnd.android.package-archive");q.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);q.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,"yzitk-update.apk");((DownloadManager)getSystemService(DOWNLOAD_SERVICE)).enqueue(q);toast("Обновление загружается. Открой уведомление после завершения загрузки.");}
        catch(Exception e){toast("Не удалось начать загрузку обновления");}
    }
    void showAuth(){chatId=null;root=baseRoot();LinearLayout card=column();card.setPadding(dp(24),dp(28),dp(24),dp(24));TextView logo=txt("YZITK",34,GREEN,true);logo.setGravity(Gravity.CENTER);card.addView(logo,lp(-1,58));TextView sub=txt("Личные сообщения без лишнего",14,MUTED,false);sub.setGravity(Gravity.CENTER);card.addView(sub,lp(-1,32));
        email=field(phoneMode?"Телефон в международном формате (+49...)":"Почта",false);pass=field("Пароль",true);username=field("Юзернейм (для регистрации)",false);card.addView(email);if(!phoneMode)card.addView(pass);
        Button mode=btn(register?"Уже есть аккаунт · Войти":"Создать аккаунт");mode.setOnClickListener(v->{register=!register;showAuth();});card.addView(mode,lp(-1,50));Button phone=btn(phoneMode?"Использовать почту":"Войти / зарегистрироваться по телефону");phone.setOnClickListener(v->{phoneMode=!phoneMode;showAuth();});card.addView(phone,lp(-1,48));
        if(register)card.addView(username);
        Button go=btn(register?"Зарегистрироваться":"Войти");go.setOnClickListener(v->auth());card.addView(go,lp(-1,52));root.addView(card,new LinearLayout.LayoutParams(-1,-2));setContentView(root);
    }
    void auth(){String em=email.getText().toString().trim(),pw=phoneMode?"":pass.getText().toString(),un=register?username.getText().toString().trim().toLowerCase():"";if(em.isEmpty()||(!phoneMode&&pw.isEmpty())||(phoneMode&&!em.matches("\\+[1-9][0-9]{7,14}"))||(register&&!un.matches("[a-z0-9_]{3,20}"))){toast(phoneMode?"Укажи номер в международном формате, например +491234567890":"Проверь почту, пароль и юзернейм (3–20 символов)");return;}final boolean reg=register;if(phoneMode){sendPhoneCode(em,un,reg);return;}runBg(()->{
        String b=DIRECT;JSONObject body=new JSONObject().put("email",em).put("password",pw);JSONObject r=requestOn(b,reg?"auth/v1/signup":"auth/v1/token?grant_type=password",body);
        JSONObject user=r.optJSONObject("user");if(user==null)user=r;String u=user.optString("id");String t=r.optString("access_token");String refresh=r.optString("refresh_token");
        if(t.isEmpty()){runOnUiThread(()->toast("Проверь почту для подтверждения регистрации, затем войди"));return;}
        base=b;saveSession(t,u,refresh,b);
        if(reg){JSONObject p=new JSONObject().put("id",u).put("email",em).put("username",un).put("display_name",un);request("rest/v1/profiles","POST",p,true);}
        loadProfileBlocking();
        runOnUiThread(()->showChats());
    });}
    void sendPhoneCode(String phone,String nick,boolean create){runBg(()->{requestOn(DIRECT,"auth/v1/otp",new JSONObject().put("phone",phone).put("create_user",create));runOnUiThread(()->{EditText code=field("Код из SMS",false);new AlertDialog.Builder(this).setTitle("Подтверждение номера").setMessage("Введи код из SMS, отправленного на "+phone).setView(code).setNegativeButton("Отмена",null).setPositiveButton("Подтвердить",(d,w)->runBg(()->{JSONObject r=requestOn(DIRECT,"auth/v1/verify",new JSONObject().put("phone",phone).put("token",code.getText().toString().trim()).put("type","sms"));String t=r.optString("access_token");JSONObject user=r.optJSONObject("user");String id=user==null?"":user.optString("id");if(t.isEmpty()||id.isEmpty())throw new Exception("Сервер не вернул сессию");saveSession(t,id,r.optString("refresh_token"),DIRECT);if(create){request("rest/v1/profiles","POST",new JSONObject().put("id",id).put("username",nick).put("display_name",nick),true);}loadProfileBlocking();runOnUiThread(()->showChats());})).show();});});}
    JSONObject requestOn(String host,String path,JSONObject data)throws Exception{String old=base;base=host;try{return request(path,"POST",data,false);}finally{base=old;}}
    void loadProfileBlocking()throws Exception{JSONArray a=array("rest/v1/profiles?select=*&id=eq."+enc(uid)+"&limit=1");if(a.length()==0)throw new Exception("Профиль не найден. Обратись к администратору.");me=a.getJSONObject(0);}
    void loadMe(){runBg(()->{try{loadProfileBlocking();runOnUiThread(()->showChats());}catch(Exception e){runOnUiThread(()->{root=baseRoot();TextView title=txt("Не удалось подключиться",21,GREEN,true);title.setPadding(dp(22),dp(28),dp(22),dp(10));root.addView(title);TextView detail=txt(msg(e),13,MUTED,false);detail.setPadding(dp(22),dp(8),dp(22),dp(20));root.addView(detail);Button retry=btn("Повторить");retry.setOnClickListener(v->loadMe());root.addView(retry,lp(-1,52));Button login=btn("Войти заново");login.setOnClickListener(v->{clearSession();me=null;showAuth();});root.addView(login,lp(-1,52));setContentView(root);});}});}
    LinearLayout baseRoot(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);l.setBackgroundColor(BG);return l;}
    LinearLayout column(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);return l;}
    LinearLayout row(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(Gravity.CENTER_VERTICAL);return l;}
    TextView txt(String s,int size,int color,boolean bold){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);if(bold)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);return t;}
    EditText field(String hint,boolean secret){EditText e=new EditText(this);e.setSingleLine(true);e.setHint(hint);e.setHintTextColor(MUTED);e.setTextColor(Color.WHITE);e.setTextSize(16);e.setPadding(dp(16),dp(8),dp(16),dp(8));e.setBackground(shape(PANEL,14));LinearLayout.LayoutParams p=lp(-1,54);p.bottomMargin=dp(12);e.setLayoutParams(p);if(secret)e.setInputType(129);return e;}
    GradientDrawable shape(int color,int radius){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(radius);return d;}
    Button btn(String s){Button b=new Button(this);b.setText(s);b.setTextColor(BG);b.setTextSize(14);b.setTypeface(Typeface.DEFAULT,Typeface.BOLD);b.setAllCaps(false);b.setBackground(shape(GREEN,16));return b;}
    int dp(float value){return (int)(value*getResources().getDisplayMetrics().density+0.5f);}
    LinearLayout.LayoutParams lp(int w,int h){return new LinearLayout.LayoutParams(w<0?w:dp(w),h<0?h:dp(h));}
    void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    void top(String title,String action,Runnable click){header=row();header.setPadding(dp(18),dp(8),dp(12),dp(8));header.setBackgroundColor(PANEL);TextView t=txt(title,22,GREEN,true);header.addView(t,new LinearLayout.LayoutParams(0,dp(58),1));if(title.startsWith("‹"))t.setOnClickListener(v->{chatId=null;showChats();});if(action!=null){Button b=btn(action);b.setOnClickListener(v->click.run());header.addView(b,lp(-2,46));}root.addView(header);}
    void showChats(){if(me==null){loadMe();return;}chatId=null;root=baseRoot();top("YZITK","＋",this::showCreateMenu);TextView who=txt((me.optString("display_name",me.optString("username"))+"  ·  @"+me.optString("username")),13,MUTED,false);who.setPadding(dp(18),dp(12),dp(18),dp(12));who.setOnClickListener(v->showProfile());root.addView(who);scroll=new ScrollView(this);body=column();body.setPadding(dp(12),dp(4),dp(12),dp(24));scroll.addView(body);root.addView(scroll,new LinearLayout.LayoutParams(-1,dp(0),1));Button logout=btn("Выйти из аккаунта");logout.setOnClickListener(v->{clearSession();me=null;showAuth();});root.addView(logout,lp(-1,48));setContentView(root);loadChats();}
    void loadChats(){if(token.isEmpty())return;runBg(()->{JSONArray rows=array("rest/v1/chat_members?select=chat_id,chats(id,type,name,created_at,chat_members(user_id,profiles(id,username,display_name,avatar_url)))&user_id=eq."+enc(uid));JSONArray parsed=new JSONArray();for(int i=0;i<rows.length();i++){JSONObject chat=rows.getJSONObject(i).optJSONObject("chats");if(chat!=null)parsed.put(chat);}if(!parsed.toString().equals(chats.toString())){chats=parsed;runOnUiThread(()->paintChats());}});}
    String chatTitle(JSONObject c){if("group".equals(c.optString("type"))||"channel".equals(c.optString("type")))return c.optString("name","Группа");JSONArray ms=c.optJSONArray("chat_members");if(ms!=null)for(int i=0;i<ms.length();i++){JSONObject p=ms.optJSONObject(i).optJSONObject("profiles");if(p!=null&&!uid.equals(p.optString("id")))return p.optString("display_name",p.optString("username","Чат"));}return "Личный чат";}
    void paintChats(){if(body==null)return;body.removeAllViews();if(chats.length()==0){TextView empty=txt("Пока нет чатов. Нажми ＋, чтобы найти человека.",15,MUTED,false);empty.setPadding(dp(16),dp(32),dp(16),dp(32));body.addView(empty);return;}for(int i=0;i<chats.length();i++){JSONObject c=chats.optJSONObject(i);String id=c.optString("id");LinearLayout item=row();item.setPadding(dp(14),dp(12),dp(14),dp(12));item.setBackground(shape(PANEL,16));LinearLayout.LayoutParams ip=lp(-1,76);ip.bottomMargin=dp(8);TextView avatar=txt(chatTitle(c).substring(0,1).toUpperCase(),22,GREEN,true);avatar.setGravity(Gravity.CENTER);avatar.setBackground(shape(BG,40));item.addView(avatar,lp(48,48));LinearLayout info=column();info.setPadding(dp(14),dp(0),dp(0),dp(0));info.addView(txt(chatTitle(c),16,Color.WHITE,true));info.addView(txt("Открыть переписку",12,MUTED,false));item.addView(info,new LinearLayout.LayoutParams(0,-2,1));item.setOnClickListener(v->openChat(id,chatTitle(c)));body.addView(item,ip);}}
    void openChat(String id,String title){chatId=id;messages=new JSONArray();root=baseRoot();top("‹  "+title,"Обновить",()->loadMessages(id));msgScroll=new ScrollView(this);body=column();body.setPadding(dp(12),dp(12),dp(12),dp(12));msgScroll.addView(body);root.addView(msgScroll,new LinearLayout.LayoutParams(-1,dp(0),1));LinearLayout bar=row();bar.setPadding(dp(8),dp(6),dp(8),dp(8));composer=field("Сообщение…",false);bar.addView(composer,new LinearLayout.LayoutParams(0,dp(52),1));Button attach=btn("＋");attach.setOnClickListener(v->pickFile());bar.addView(attach,lp(48,50));Button gift=btn("🎁");gift.setOnClickListener(v->openGiftShopForChat());bar.addView(gift,lp(54,50));Button send=btn("➤");send.setOnClickListener(v->sendMessage());bar.addView(send,lp(64,50));root.addView(bar);setContentView(root);loadMessages(id);}
    void loadMessages(String id){runBg(()->{JSONArray a=array("rest/v1/messages?select=*&chat_id=eq."+enc(id)+"&order=created_at.asc&limit=300");if(!id.equals(chatId))return;if(!a.toString().equals(messages.toString())){messages=a;runOnUiThread(()->paintMessages());}});}
    void paintMessages(){
        if(body==null)return;body.removeAllViews();
        for(int i=0;i<messages.length();i++){
            JSONObject m=messages.optJSONObject(i);if(m==null)continue;
            boolean own=uid.equals(m.optString("sender_id"));String raw=m.optString("content"),shown=raw,link=null,giftId=null,kind="";
            if(raw.startsWith("[[gift|")&&raw.endsWith("]]")){giftId=raw.substring(7,raw.length()-2);shown="🎁 Подарок";}
            if((raw.startsWith("[[file|")||raw.startsWith("[[image|")||raw.startsWith("[[video|")||raw.startsWith("[[audio|"))&&raw.endsWith("]]")){
                String[] z=raw.substring(2,raw.length()-2).split("\\|");if(z.length>1){kind=z[0];link=z[1];shown=kind.equals("file")?(z.length>2?java.net.URLDecoder.decode(z[2]):"Файл"):kind.equals("image")?"Фото":kind.equals("video")?"Видео":"Голосовое сообщение";}
            }
            LinearLayout wrap=row();wrap.setGravity(own?Gravity.RIGHT:Gravity.LEFT);
            LinearLayout bubble=column();bubble.setPadding(dp(12),dp(10),dp(12),dp(10));bubble.setBackground(shape(own?Color.rgb(20,65,39):PANEL,16));
            if("image".equals(kind)&&link!=null){
                ImageView preview=new ImageView(this);preview.setScaleType(ImageView.ScaleType.CENTER_CROP);preview.setBackground(shape(BG,12));bubble.addView(preview,lp(220,170));loadImageAsync(preview,link);
                bubble.addView(txt("Фото",13,Color.WHITE,true));
            }else{
                TextView text=txt(shown,15,Color.WHITE,false);bubble.addView(text);
            }
            if(link!=null){String open=link;bubble.setOnClickListener(v->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(open)));}catch(Exception e){toast("Не удалось открыть файл");}});}
            if(giftId!=null){String gid=giftId;bubble.setOnClickListener(v->showGiftDetail(gid));}
            final String copyText=shown;
            bubble.setOnLongClickListener(v->{
                String mid=m.optString("id"),copy=copyText;String[] actions=own?new String[]{"Копировать","Закрепить","Удалить"}:new String[]{"Копировать","Закрепить"};
                new AlertDialog.Builder(this).setItems(actions,(dlg,n)->{
                    String a=actions[n];
                    if(a.equals("Копировать")){((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("message",copy));toast("Скопировано");}
                    else if(a.equals("Закрепить"))runBg(()->{request("rest/v1/rpc/pin_message","POST",new JSONObject().put("p_msg",mid),true);runOnUiThread(()->toast("Сообщение закреплено"));});
                    else if(a.equals("Удалить"))new AlertDialog.Builder(this).setMessage("Удалить сообщение?").setNegativeButton("Отмена",null).setPositiveButton("Удалить",(dd,ww)->runBg(()->{request("rest/v1/messages?id=eq."+enc(mid),"DELETE",null,true);loadMessages(chatId);})).show();
                }).show();return true;
            });
            LinearLayout.LayoutParams bp=lp(-2,-2);bp.width=Math.min((int)(getResources().getDisplayMetrics().widthPixels*.78),bubble.getMinimumWidth());
            bubble.setMinimumWidth(80);wrap.addView(bubble);LinearLayout.LayoutParams p=lp(-1,-2);p.bottomMargin=dp(8);body.addView(wrap,p);
        }
        msgScroll.post(()->msgScroll.fullScroll(View.FOCUS_DOWN));
    }
    void sendMessage(){
        String text=composer.getText().toString().trim(),id=chatId;if(text.isEmpty()||id==null)return;
        composer.setText("");String localId="local-"+System.currentTimeMillis();
        try{messages.put(new JSONObject().put("id",localId).put("chat_id",id).put("sender_id",uid).put("content",text).put("created_at",new java.util.Date().toString()));paintMessages();}catch(Exception ignored){}
        runBg(()->{
            try{JSONObject d=new JSONObject().put("chat_id",id).put("sender_id",uid).put("content",text);request("rest/v1/messages","POST",d,true);loadMessages(id);}
            catch(Exception e){
                JSONArray keep=new JSONArray();for(int i=0;i<messages.length();i++){JSONObject m=messages.optJSONObject(i);if(m!=null&&!localId.equals(m.optString("id")))keep.put(m);}messages=keep;
                runOnUiThread(()->{if(id.equals(chatId))paintMessages();toast("Не удалось отправить: "+msg(e));});
            }
        });
    }
    void showCreateMenu(){new AlertDialog.Builder(this).setTitle("Создать").setItems(new String[]{"Личный чат","Группу","Канал"},(d,n)->{if(n==0)newChat();else if(n==1)newGroup();else newChannel();}).show();}
    void newChannel(){EditText name=field("Название канала",false);new AlertDialog.Builder(this).setTitle("Новый канал").setView(name).setNegativeButton("Отмена",null).setPositiveButton("Создать",(d,w)->{String n=name.getText().toString().trim();if(n.isEmpty()){toast("Укажи название канала");return;}runBg(()->{JSONObject cr=request("rest/v1/chats?select=id","POST",new JSONObject().put("type","channel").put("name",n).put("created_by",uid),true);JSONArray ca=cr.optJSONArray("array");JSONObject chat=ca!=null&&ca.length()>0?ca.getJSONObject(0):cr;String cid=chat.getString("id");request("rest/v1/chat_members","POST",new JSONObject().put("chat_id",cid).put("user_id",uid),true);runOnUiThread(()->openChat(cid,n));});}).show();}
    void newGroup(){LinearLayout box=column();EditText name=field("Название группы",false);EditText members=field("Юзернеймы через запятую",false);box.addView(name);box.addView(members);new AlertDialog.Builder(this).setTitle("Новая группа").setView(box).setNegativeButton("Отмена",null).setPositiveButton("Создать",(d,w)->createGroup(name.getText().toString().trim(),members.getText().toString().trim())).show();}
    void createGroup(String name,String raw){if(name.isEmpty()){toast("Укажи название группы");return;}runBg(()->{JSONObject cr=request("rest/v1/chats?select=id","POST",new JSONObject().put("type","group").put("name",name).put("created_by",uid),true);JSONArray ca=cr.optJSONArray("array");JSONObject c=ca!=null&&ca.length()>0?ca.getJSONObject(0):cr;String cid=c.getString("id");request("rest/v1/chat_members","POST",new JSONObject().put("chat_id",cid).put("user_id",uid),true);if(!raw.isEmpty()){for(String nick:raw.split(",")){String q=nick.trim().replaceFirst("^@","").toLowerCase();if(!q.matches("[a-z0-9_]{3,20}"))continue;JSONArray found=array("rest/v1/profiles?select=id&username=eq."+enc(q)+"&limit=1");if(found.length()>0)request("rest/v1/chat_members","POST",new JSONObject().put("chat_id",cid).put("user_id",found.getJSONObject(0).getString("id")),true);}}runOnUiThread(()->openChat(cid,name));});}
    void showProfile(){if(me==null)return;root=baseRoot();top("‹  Профиль","Сохранить",()->saveProfile());LinearLayout card=column();card.setPadding(dp(18),dp(20),dp(18),dp(20));TextView title=txt(me.optString("display_name",me.optString("username")),24,GREEN,true);card.addView(title);card.addView(txt("@"+me.optString("username"),14,MUTED,false));EditText display=field("Отображаемое имя",false);display.setText(me.optString("display_name",""));card.addView(display);EditText about=field("О себе",false);about.setText(me.optString("bio",""));card.addView(about);root.addView(card);Button gifts=btn("Мои подарки");gifts.setOnClickListener(v->showGifts());root.addView(gifts,lp(-1,50));Button logout=btn("Выйти из аккаунта");logout.setOnClickListener(v->{clearSession();me=null;showAuth();});root.addView(logout,lp(-1,50));setContentView(root);profileName=display;profileBio=about;}
    EditText profileName,profileBio;
    void saveProfile(){if(profileName==null)return;String n=profileName.getText().toString().trim(),b=profileBio.getText().toString().trim();if(n.isEmpty()){toast("Имя не может быть пустым");return;}runBg(()->{JSONObject patch=new JSONObject().put("display_name",n).put("bio",b);request("rest/v1/profiles?id=eq."+enc(uid),"PATCH",patch,true);me.put("display_name",n);me.put("bio",b);runOnUiThread(()->toast("Профиль сохранён"));});}
    void showGiftDetail(String id){runBg(()->{JSONArray rows=array("rest/v1/user_gifts?select=id,serial,msg,anon,created_at,gifts(name,price,rarity,kind,supply)&id=eq."+enc(id)+"&limit=1");if(rows.length()==0){runOnUiThread(()->toast("Подарок не найден"));return;}JSONObject ug=rows.getJSONObject(0),g=ug.optJSONObject("gifts");String details=(g==null?"Подарок":g.optString("name","Подарок"))+"\n"+(g==null?"":g.optString("rarity",""))+"\n"+(ug.optString("serial").isEmpty()?"": "NFT #"+ug.optString("serial"))+"\n"+ug.optString("msg","");runOnUiThread(()->new AlertDialog.Builder(this).setTitle("🎁 Подарок").setMessage(details).setPositiveButton("OK",null).show());});}
    void openGiftShopForChat(){String id=chatId;if(id==null)return;runBg(()->{JSONArray members=array("rest/v1/chat_members?select=user_id&chat_id=eq."+enc(id));String peer=null;for(int i=0;i<members.length();i++){String x=members.getJSONObject(i).optString("user_id");if(!uid.equals(x)){peer=x;break;}}if(peer==null){runOnUiThread(()->toast("Не удалось определить получателя"));return;}String to=peer;JSONArray gifts=array("rest/v1/gifts?select=id,name,emoji,price,kind,supply,sold,rarity&order=price.asc");JSONArray available=new JSONArray();for(int i=0;i<gifts.length();i++){JSONObject g=gifts.getJSONObject(i);int supply=g.optInt("supply",0),sold=g.optInt("sold",0);if(supply<=0||sold<supply)available.put(g);}JSONArray wallets=array("rest/v1/prime_wallets?select=balance_t&limit=1");String balance=wallets.length()>0?wallets.getJSONObject(0).optString("balance_t","?"):"?";runOnUiThread(()->showGiftChoices(to,available,balance));});}
    void showGiftChoices(String to,JSONArray items,String balance){if(items.length()==0){toast("Каталог подарков пуст");return;}String[] labels=new String[items.length()];for(int i=0;i<items.length();i++){JSONObject g=items.optJSONObject(i);labels[i]=g.optString("emoji","🎁")+"  "+g.optString("name","Подарок")+" — "+g.optString("price","?")+" TIX";}new AlertDialog.Builder(this).setTitle("Подарки · баланс "+balance+" TIX").setItems(labels,(d,n)->{JSONObject g=items.optJSONObject(n);EditText note=field("Сообщение к подарку",false);CheckBox anon=new CheckBox(this);anon.setText("Скрыть отправителя");anon.setTextColor(Color.WHITE);LinearLayout box=column();box.addView(note);box.addView(anon);new AlertDialog.Builder(this).setTitle("Подарить "+g.optString("name")).setView(box).setNegativeButton("Отмена",null).setPositiveButton("Отправить",(x,w)->runBg(()->{JSONObject result=request("rest/v1/rpc/send_gift","POST",new JSONObject().put("p_gift",g.optLong("id")).put("p_to",to).put("p_msg",note.getText().toString()).put("p_anon",anon.isChecked()),true);boolean ok=result.optBoolean("ok",false);runOnUiThread(()->toast(ok?"Подарок отправлен 🎁":"Не удалось отправить подарок: проверь баланс и наличие"));})).show();}).show();}
    void showGifts(){
        root=baseRoot();top("‹  Мои подарки",null,null);body=column();body.setPadding(dp(14),dp(14),dp(14),dp(24));
        ScrollView sc=new ScrollView(this);sc.addView(body);root.addView(sc,new LinearLayout.LayoutParams(-1,dp(0),1));setContentView(root);
        runBg(()->{
            JSONArray owned=array("rest/v1/user_gifts?select=id,serial,msg,anon,created_at,gifts(name,emoji,rarity,kind,image_url,collection)&owner_id=eq."+enc(uid)+"&order=id.desc&limit=100");
            runOnUiThread(()->{
                body.removeAllViews();
                if(owned.length()==0){TextView empty=txt("Пока подарков нет. Открой магазин в чате, чтобы отправить первый.",15,MUTED,false);empty.setPadding(dp(12),dp(28),dp(12),dp(28));body.addView(empty);return;}
                for(int i=0;i<owned.length();i++){
                    JSONObject ug=owned.optJSONObject(i),g=ug==null?null:ug.optJSONObject("gifts");if(g==null)continue;
                    String name=g.optString("name","Подарок"),rarity=g.optString("rarity","common"),image=g.optString("image_url","");
                    int tint=rarityColor(rarity);
                    LinearLayout card=row();card.setPadding(dp(12),dp(10),dp(12),dp(10));card.setBackground(shape(PANEL,18));
                    LinearLayout.LayoutParams cp=lp(-1,104);cp.bottomMargin=dp(10);
                    ImageView art=new ImageView(this);art.setScaleType(ImageView.ScaleType.CENTER_CROP);art.setBackground(shape(tint,14));card.addView(art,lp(82,82));
                    LinearLayout info=column();info.setPadding(dp(14),dp(4),dp(0),dp(0));info.addView(txt(name,16,Color.WHITE,true));info.addView(txt(g.optString("collection","Коллекция"),12,MUTED,false));
                    String serial=ug.optString("serial","");info.addView(txt(serial.isEmpty()?"Подарок":"Коллекционный · #"+serial,12,tint,true));
                    card.addView(info,new LinearLayout.LayoutParams(0,-2,1));card.setOnClickListener(v->showGiftDetail(ug.optString("id")));body.addView(card,cp);
                    if(!image.isEmpty())loadImageAsync(art,image);
                }
            });
        });
    }
    int rarityColor(String rarity){
        switch(rarity.toLowerCase(Locale.ROOT)){
            case "uncommon":return Color.rgb(55,105,82);
            case "rare":return Color.rgb(49,91,130);
            case "epic":return Color.rgb(105,73,153);
            case "legendary":return Color.rgb(155,119,48);
            default:return Color.rgb(54,68,82);
        }
    }
    void loadImageAsync(ImageView target,String url){
        new Thread(()->{
            HttpURLConnection c=null;
            try{
                c=(HttpURLConnection)new URL(url).openConnection();c.setConnectTimeout(7000);c.setReadTimeout(10000);c.setInstanceFollowRedirects(true);
                try(InputStream in=c.getInputStream()){
                    android.graphics.Bitmap bitmap=android.graphics.BitmapFactory.decodeStream(in);
                    if(bitmap!=null)runOnUiThread(()->{if(target.getParent()!=null)target.setImageBitmap(bitmap);});
                }
            }catch(Exception ignored){}finally{if(c!=null)c.disconnect();}
        },"gift-image").start();
    }
    void newChat(){LinearLayout box=column();EditText q=field("Юзернейм человека",false);box.addView(q);new AlertDialog.Builder(this).setTitle("Новый чат").setView(box).setNegativeButton("Отмена",null).setPositiveButton("Найти", (d,w)->searchUser(q.getText().toString().trim().toLowerCase())).show();}
    void searchUser(String q){if(q.length()<2){toast("Введи минимум 2 символа");return;}runBg(()->{JSONArray a=array("rest/v1/profiles?select=id,username,display_name&id=neq."+enc(uid)+"&username=ilike.*"+enc(q)+"*&limit=20");if(a.length()==0){runOnUiThread(()->toast("Пользователь не найден"));return;}String[] labels=new String[a.length()];for(int i=0;i<a.length();i++){JSONObject p=a.getJSONObject(i);labels[i]=p.optString("display_name",p.optString("username"))+"  @"+p.optString("username");}runOnUiThread(()->new AlertDialog.Builder(this).setTitle("Выбери пользователя").setItems(labels,(d,n)->createDirect(a.optJSONObject(n))).show());});}
    void createDirect(JSONObject user){runBg(()->{JSONObject cr=request("rest/v1/chats?select=id","POST",new JSONObject().put("type","direct").put("created_by",uid),true);JSONArray ca=cr.optJSONArray("array");JSONObject c=ca!=null&&ca.length()>0?ca.getJSONObject(0):cr;String cid=c.getString("id");request("rest/v1/chat_members","POST",new JSONObject().put("chat_id",cid).put("user_id",uid),true);request("rest/v1/chat_members","POST",new JSONObject().put("chat_id",cid).put("user_id",user.getString("id")),true);runOnUiThread(()->openChat(cid,user.optString("display_name",user.optString("username"))));});}

    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==PICK_FILE&&resultCode==RESULT_OK&&data!=null&&data.getData()!=null){
            Uri uri=data.getData();
            try{getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}
            uploadPickedFile(uri);
        }
    }
    void pickFile(){
        if(chatId==null)return;
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try{startActivityForResult(i,PICK_FILE);}catch(Exception e){toast("Не удалось открыть выбор файлов");}
    }
    void uploadPickedFile(Uri uri){
        String id=chatId;
        if(id==null)return;
        runBg(()->{
            String name="file";
            try(android.database.Cursor c=getContentResolver().query(uri,null,null,null,null)){
                if(c!=null&&c.moveToFirst()){int ix=c.getColumnIndex(OpenableColumns.DISPLAY_NAME);if(ix>=0)name=c.getString(ix);}
            }catch(Exception ignored){}
            String mime=getContentResolver().getType(uri);if(mime==null)mime="application/octet-stream";
            byte[] bytes;
            try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream out=new ByteArrayOutputStream()){
                if(in==null)throw new Exception("Не удалось открыть файл");
                byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>20*1024*1024)throw new Exception("Файл больше 20 МБ");out.write(buf,0,n);}bytes=out.toByteArray();
            }
            String safe=name.replaceAll("[^A-Za-z0-9._-]","_");
            String object=uid+"/media/"+id+"/"+UUID.randomUUID().toString()+"_"+safe;
            HttpURLConnection c=(HttpURLConnection)new URL(DIRECT+"/storage/v1/object/avatars/"+object.replace(" ","%20")).openConnection();
            try{
                c.setRequestMethod("POST");c.setConnectTimeout(15000);c.setReadTimeout(30000);c.setDoOutput(true);
                c.setRequestProperty("apikey",KEY);c.setRequestProperty("Authorization","Bearer "+token);
                c.setRequestProperty("Content-Type",mime);c.setRequestProperty("x-upsert","false");
                try(OutputStream out=c.getOutputStream()){out.write(bytes);}
                int code=c.getResponseCode();
                if(code<200||code>=300){InputStream err=c.getErrorStream();ByteArrayOutputStream eb=new ByteArrayOutputStream();if(err!=null){byte[] b=new byte[2048];int z;while((z=err.read(b))!=-1)eb.write(b,0,z);}throw new Exception("Хранилище отклонило файл: "+eb.toString("UTF-8"));}
            }finally{c.disconnect();}
            String publicUrl=DIRECT+"/storage/v1/object/public/avatars/"+object.replace(" ","%20");
            String encodedName=java.net.URLEncoder.encode(name,"UTF-8");
            String kind=mime.startsWith("image/")?"image":mime.startsWith("video/")?"video":mime.startsWith("audio/")?"audio":"file";
            String content="[["+kind+"|"+publicUrl+"|"+encodedName+"]]";
            request("rest/v1/messages","POST",new JSONObject().put("chat_id",id).put("sender_id",uid).put("content",content),true);
            runOnUiThread(()->{toast("Файл отправлен");loadMessages(id);});
        });
    }
}
