// Gerado por scripts/generate-schema.mjs — não edite à mão.
export const SCHEMA = {
  "User": {
    "table": "users",
    "columns": [
      "id",
      "email",
      "full_name",
      "role",
      "created_date",
      "updated_date",
      "nome_completo",
      "nome_preferido",
      "cpf",
      "data_nascimento",
      "telefone",
      "cep",
      "rua",
      "numero",
      "complemento",
      "bairro",
      "cidade",
      "estado",
      "plataforma",
      "foto",
      "status_verificacao",
      "motivo_reprovacao",
      "disponibilidade",
      "receber_alertas",
      "receber_alertas_regionais",
      "localizacao_compartilhada",
      "latitude",
      "longitude",
      "localizacao_atualizada",
      "vezes_ajudou",
      "reputacao",
      "bloqueado",
      "suspenso",
      "lider_estado",
      "lider_estados",
      "lider_todos_estados",
      "lider_ativo",
      "tema",
      "receber_alertas_proximidade"
    ]
  },
  "AdminLog": {
    "table": "admin_log",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "admin_id",
      "admin_name",
      "action",
      "target_type",
      "target_id"
    ]
  },
  "AppSetting": {
    "table": "app_setting",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "chave",
      "valor",
      "tipo",
      "descricao"
    ]
  },
  "Benefit": {
    "table": "benefit",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "title",
      "description",
      "company_name",
      "image_url",
      "link_url",
      "whatsapp_link",
      "address",
      "city",
      "state",
      "map_link",
      "extra_info",
      "area_mode",
      "target_states",
      "target_cities",
      "start_date",
      "end_date",
      "paused",
      "audience_estimate",
      "notifications_sent"
    ]
  },
  "BenefitClick": {
    "table": "benefit_click",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "benefit_id",
      "user_id",
      "link_url"
    ]
  },
  "BenefitView": {
    "table": "benefit_view",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "benefit_id",
      "user_id"
    ]
  },
  "EmergencyAlert": {
    "table": "emergency_alert",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "user_id",
      "user_name",
      "user_foto",
      "tipo",
      "latitude",
      "longitude",
      "bairro",
      "status",
      "notificados_count",
      "aceitaram_count",
      "resolved_at"
    ]
  },
  "EmergencyResponder": {
    "table": "emergency_responder",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "emergency_id",
      "user_id",
      "user_name",
      "user_foto",
      "distance",
      "status",
      "accepted_at",
      "arrived_at"
    ]
  },
  "IdentityVerification": {
    "table": "identity_verification",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "user_id",
      "user_name",
      "nome_verificacao",
      "nome_completo",
      "cep_verificacao",
      "cep",
      "estado",
      "cidade",
      "bairro",
      "rua",
      "numero",
      "complemento",
      "telefone",
      "email",
      "nome_diverge",
      "documento",
      "documento_type",
      "foto_documento",
      "foto_frente",
      "foto_verso",
      "selfie_documento",
      "foto_usuario",
      "video_verificacao",
      "termos_aceitos",
      "termos_data",
      "termos_versao",
      "status",
      "motivo_reprovacao",
      "data_analise",
      "admin_responsavel"
    ]
  },
  "LeaderAction": {
    "table": "leader_action",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "leader_id",
      "leader_name",
      "estado",
      "action",
      "alert_id",
      "alert_tipo",
      "regiao",
      "raio_km",
      "destinatarios_estimados"
    ]
  },
  "Message": {
    "table": "message",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "emergency_id",
      "sender_id",
      "sender_name",
      "message",
      "is_quick"
    ]
  },
  "Notification": {
    "table": "notification",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "user_id",
      "type",
      "title",
      "body",
      "emergency_id",
      "benefit_id",
      "read"
    ]
  },
  "ProximityAlert": {
    "table": "proximity_alert",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "user_id",
      "user_name",
      "user_foto",
      "user_verificado",
      "message",
      "audio_url",
      "has_audio",
      "latitude",
      "longitude",
      "radius_meters",
      "estado",
      "cidade",
      "status",
      "recipients_count",
      "views_count",
      "likes_count",
      "thanks_count",
      "expires_at",
      "removed_by_admin"
    ]
  },
  "ProximityAlertReaction": {
    "table": "proximity_alert_reaction",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "alert_id",
      "user_id",
      "type"
    ]
  },
  "ProximityAlertRecipient": {
    "table": "proximity_alert_recipient",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "alert_id",
      "user_id",
      "distance",
      "read"
    ]
  },
  "ProximityAlertView": {
    "table": "proximity_alert_view",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "alert_id",
      "user_id"
    ]
  },
  "PushDevice": {
    "table": "push_device",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "user_id",
      "endpoint",
      "p256dh",
      "auth_key",
      "platform",
      "user_agent",
      "active",
      "permission",
      "last_used"
    ]
  },
  "PushLog": {
    "table": "push_log",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "push_type",
      "user_id",
      "device_id",
      "emergency_id",
      "regional_alert_id",
      "title",
      "status",
      "channel",
      "error",
      "delivered",
      "opened",
      "accepted",
      "ignored"
    ]
  },
  "Rating": {
    "table": "rating",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "emergency_id",
      "evaluator_id",
      "evaluated_user_id",
      "rating",
      "comment",
      "tags"
    ]
  },
  "RegionalAlert": {
    "table": "regional_alert",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "leader_id",
      "leader_name",
      "estado",
      "cidade",
      "cep",
      "raio_km",
      "center_lat",
      "center_lng",
      "area_mode",
      "tipo",
      "titulo",
      "descricao",
      "data_evento",
      "horario",
      "local",
      "destinatarios_estimados"
    ]
  },
  "Report": {
    "table": "report",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "reporter_id",
      "reporter_name",
      "reported_user_id",
      "reported_user_name",
      "emergency_id",
      "category",
      "description",
      "status"
    ]
  },
  "Subscription": {
    "table": "subscription",
    "columns": [
      "id",
      "created_date",
      "updated_date",
      "created_by",
      "created_by_id",
      "user_id",
      "user_name",
      "status",
      "amount",
      "start_date",
      "expiration_date",
      "payment_id"
    ]
  }
};
