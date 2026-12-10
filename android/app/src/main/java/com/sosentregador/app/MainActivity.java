package com.sosentregador.app;

import android.content.Intent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** Quando o app é aberto pelo ACEITAR do alarme de SOS, vai direto para a tela de responder. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openSosUrl(intent);
    }

    private void openSosUrl(Intent intent) {
        if (intent == null || bridge == null) return;
        String path = intent.getStringExtra(SosAlarm.EXTRA_URL);
        if (path == null || !path.startsWith("/") || path.startsWith("//")) return;
        intent.removeExtra(SosAlarm.EXTRA_URL);
        SosAlarm.stop(this);
        String target = bridge.getLocalUrl() + path;
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(target));
    }
}
