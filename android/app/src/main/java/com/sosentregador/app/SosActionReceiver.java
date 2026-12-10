package com.sosentregador.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Botão RECUSAR da notificação de SOS: para o alarme. */
public class SosActionReceiver extends BroadcastReceiver {

    public static final String ACTION_DECLINE = "com.sosentregador.app.SOS_DECLINE";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (ACTION_DECLINE.equals(intent.getAction())) {
            SosAlarm.stop(context);
        }
    }
}
