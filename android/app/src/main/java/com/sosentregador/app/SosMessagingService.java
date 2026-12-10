package com.sosentregador.app;

import androidx.annotation.NonNull;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * Recebe as mensagens do Firebase. As de SOS no modo alarme ("modo": "alarm")
 * viram o alarme com tela cheia; as demais seguem para o plugin do Capacitor
 * como antes.
 *
 * Substitui o serviço do plugin no AndroidManifest (só um serviço pode receber
 * as mensagens do Firebase).
 */
public class SosMessagingService extends MessagingService {

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();
        if ("alarm".equals(data.get("modo"))) {
            SosAlarm.show(this, data);
            return;
        }
        super.onMessageReceived(remoteMessage);
    }
}
