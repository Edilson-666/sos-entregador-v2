package com.sosentregador.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Ponte entre o app (JavaScript) e o "modo Disponível" (SosLocationService).
 * Usado em src/lib/availabilityMode.js.
 */
@CapacitorPlugin(name = "SosLocation")
public class SosLocationPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        String url = call.getString("url");
        String anonKey = call.getString("anonKey", "");
        String token = call.getString("token");
        if (url == null || token == null) {
            call.reject("url e token são obrigatórios");
            return;
        }
        if (!SosLocationService.hasLocationPermission(getContext())) {
            call.reject("Sem permissão de localização");
            return;
        }
        try {
            SosLocationService.start(getContext(), url, anonKey, token);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível ligar o modo Disponível", e);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        SosLocationService.stop(getContext());
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("configured", getContext()
            .getSharedPreferences(SosLocationService.PREFS, android.content.Context.MODE_PRIVATE)
            .getString(SosLocationService.KEY_TOKEN, null) != null);
        call.resolve(ret);
    }
}
