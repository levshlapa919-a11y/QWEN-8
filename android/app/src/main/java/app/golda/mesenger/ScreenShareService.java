package app.golda.mesenger;

import android.app.*;
import android.content.*;
import android.media.projection.*;
import android.os.*;
import androidx.core.app.NotificationCompat;
import org.webrtc.*;
import java.util.*;

public class ScreenShareService extends Service {
    public static final String ACTION_START="app.golda.mesenger.SCREEN_START";
    public static final String ACTION_STOP="app.golda.mesenger.SCREEN_STOP";
    public static final String EXTRA_RESULT_CODE="resultCode";
    public static final String EXTRA_DATA="projectionData";
    private static final int NOTIFICATION_ID=4104;
    private static ScreenShareService instance;
    private PeerConnectionFactory factory;
    private PeerConnection peer;
    private ScreenCapturerAndroid capturer;
    private SurfaceTextureHelper textureHelper;
    private VideoSource videoSource;
    private VideoTrack videoTrack;
    private MediaProjection.Callback projectionCallback;

    @Override public void onCreate() {
        super.onCreate(); instance=this;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch=new NotificationChannel("yzitk_screen","Демонстрация экрана",NotificationManager.IMPORTANCE_LOW);
            ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
        }
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId) {
        if (intent==null || ACTION_STOP.equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
        if (!ACTION_START.equals(intent.getAction())) return START_NOT_STICKY;
        startForeground(NOTIFICATION_ID,new NotificationCompat.Builder(this,"yzitk_screen")
            .setSmallIcon(android.R.drawable.ic_menu_view).setContentTitle("YZITK — демонстрация экрана")
            .setContentText("Экран передаётся собеседнику").setOngoing(true).build());
        int code=intent.getIntExtra(EXTRA_RESULT_CODE,Activity.RESULT_CANCELED);
        Intent data=intent.getParcelableExtra(EXTRA_DATA);
        if (data==null || code!=Activity.RESULT_OK) { fail("Не получено разрешение MediaProjection"); return START_NOT_STICKY; }
        startCapture(code,data);
        return START_NOT_STICKY;
    }
    private void startCapture(int resultCode,Intent data) {
        try {
            PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(this).createInitializationOptions());
            factory=PeerConnectionFactory.builder()
                .setVideoEncoderFactory(new DefaultVideoEncoderFactory(EglBase.create().getEglBaseContext(),true,true))
                .setVideoDecoderFactory(new DefaultVideoDecoderFactory(EglBase.create().getEglBaseContext())).createPeerConnectionFactory();
            List<PeerConnection.IceServer> ice=Arrays.asList(
                PeerConnection.IceServer.builder("stun:stun.l.google.com:19302").createIceServer(),
                PeerConnection.IceServer.builder("stun:stun.cloudflare.com:3478").createIceServer(),
                PeerConnection.IceServer.builder("turn:openrelay.metered.ca:80").setUsername("openrelayproject").setPassword("openrelayproject").createIceServer(),
                PeerConnection.IceServer.builder("turn:openrelay.metered.ca:443").setUsername("openrelayproject").setPassword("openrelayproject").createIceServer());
            PeerConnection.RTCConfiguration cfg=new PeerConnection.RTCConfiguration(ice);
            peer=factory.createPeerConnection(cfg,new PeerConnection.Observer() {
                public void onSignalingChange(PeerConnection.SignalingState s) {}
                public void onIceConnectionChange(PeerConnection.IceConnectionState s) { if(s==PeerConnection.IceConnectionState.FAILED||s==PeerConnection.IceConnectionState.DISCONNECTED) Main.dispatchScreenEvent("{\\"type\\":\\"state\\",\\"state\\":\\"disconnected\\"}"); }
                public void onIceConnectionReceivingChange(boolean b) {}
                public void onIceGatheringChange(PeerConnection.IceGatheringState s) {}
                public void onIceCandidate(IceCandidate c) { Main.dispatchScreenEvent("{\\"type\\":\\"ice\\",\\"candidate\\":\\""+esc(c.sdp)+"\\",\\"mid\\":\\""+esc(c.sdpMid)+"\\",\\"line\\":"+c.sdpMLineIndex+"}"); }
                public void onIceCandidatesRemoved(IceCandidate[] c) {}
                public void onAddStream(MediaStream s) {}
                public void onRemoveStream(MediaStream s) {}
                public void onDataChannel(DataChannel c) {}
                public void onRenegotiationNeeded() {}
                public void onAddTrack(RtpReceiver r,MediaStream[] s) {}
                public void onTrack(RtpTransceiver t) {}
            });
            if(peer==null) throw new IllegalStateException("PeerConnection unavailable");
            videoSource=factory.createVideoSource(true);
            textureHelper=SurfaceTextureHelper.create("YZITK-ScreenCapture",EglBase.create().getEglBaseContext());
            capturer=new ScreenCapturerAndroid(data,new MediaProjection.Callback(){ @Override public void onStop(){ stopCapture(); stopSelf(); }});
            capturer.initialize(textureHelper,getApplicationContext(),videoSource.getCapturerObserver());
            capturer.startCapture(1280,720,15);
            videoTrack=factory.createVideoTrack("yzitk-screen",videoSource);
            peer.addTrack(videoTrack,Collections.singletonList("yzitk-screen-stream"));
            peer.createOffer(new SimpleSdpObserver(){
                @Override public void onCreateSuccess(SessionDescription s){
                    peer.setLocalDescription(new SimpleSdpObserver(),s);
                    Main.dispatchScreenEvent("{\\"type\\":\\"offer\\",\\"sdp\\":\\""+esc(s.description)+"\\"}");
                }
            },new MediaConstraints());
            Main.dispatchScreenEvent("{\\"type\\":\\"state\\",\\"state\\":\\"capturing\\"}");
        } catch(Exception e) { fail("Не удалось запустить захват экрана: "+e.getMessage()); }
    }
    public static void setRemoteAnswer(String sdp) {
        ScreenShareService s=instance; if(s==null||s.peer==null)return;
        s.peer.setRemoteDescription(new SimpleSdpObserver(),new SessionDescription(SessionDescription.Type.ANSWER,sdp));
    }
    public static void addRemoteIce(String candidate,String mid,int line) {
        ScreenShareService s=instance; if(s==null||s.peer==null)return;
        s.peer.addIceCandidate(new IceCandidate(mid,line,candidate));
    }
    public static void stop(Context c) { Intent i=new Intent(c,ScreenShareService.class); i.setAction(ACTION_STOP); c.startService(i); }
    private void fail(String m){ Main.dispatchScreenEvent("{\\"type\\":\\"error\\",\\"message\\":\\""+esc(m)+"\\"}"); stopSelf(); }
    private static String esc(String s){ return s==null?"":s.replace("\\\\","\\\\\\\\").replace("\\"","\\\\\\"").replace("\\n","\\\\n").replace("\\r",""); }
    private void stopCapture(){
        try{if(capturer!=null)capturer.stopCapture();}catch(Exception ignored){}
        try{if(capturer!=null)capturer.dispose();}catch(Exception ignored){}
        try{if(peer!=null)peer.close();}catch(Exception ignored){}
        try{if(peer!=null)peer.dispose();}catch(Exception ignored){}
        try{if(videoTrack!=null)videoTrack.dispose();}catch(Exception ignored){}
        try{if(videoSource!=null)videoSource.dispose();}catch(Exception ignored){}
        try{if(textureHelper!=null)textureHelper.dispose();}catch(Exception ignored){}
        try{if(factory!=null)factory.dispose();}catch(Exception ignored){}
        capturer=null;peer=null;videoTrack=null;videoSource=null;textureHelper=null;factory=null;
    }
    @Override public void onDestroy(){ stopCapture(); instance=null; stopForeground(true); super.onDestroy(); }
    @Override public android.os.IBinder onBind(Intent i){return null;}
    private static class SimpleSdpObserver implements SdpObserver {
        public void onCreateSuccess(SessionDescription s){} public void onSetSuccess(){}
        public void onCreateFailure(String e){Main.dispatchScreenEvent("{\\"type\\":\\"error\\",\\"message\\":\\""+e.replace("\\"","'")+"\\"}");}
        public void onSetFailure(String e){Main.dispatchScreenEvent("{\\"type\\":\\"error\\",\\"message\\":\\""+e.replace("\\"","'")+"\\"}");}
    }
}
