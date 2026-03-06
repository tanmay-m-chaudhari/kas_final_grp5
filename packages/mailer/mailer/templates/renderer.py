TEMPLATES: dict[str, dict[str, str]] = {
    "welcome": {
        "html": "<h1>Welcome, {name}!</h1><p>Your account is ready at {app_name}.</p>",
        "text": "Welcome, {name}! Your account is ready at {app_name}.",
    },
    "password_reset": {
        "html": "<h1>Password Reset</h1><p><a href='{reset_url}'>Reset password</a> — expires in {expiry_minutes} min.</p>",
        "text": "Reset your password: {reset_url} (expires in {expiry_minutes} min)",
    },
    "order_confirmation": {
        "html": "<h1>Order #{order_id} Confirmed</h1><p>Total: ${total}</p>",
        "text": "Order #{order_id} confirmed. Total: ${total}",
    },
    "notification": {
        "html": "<h1>{title}</h1><p>{message}</p>",
        "text": "{title}: {message}",
    },
}


def render(template_name: str, payload: dict) -> tuple[str, str]:
    tmpl = TEMPLATES.get(template_name)
    if not tmpl:
        raise ValueError(f"Unknown template: {template_name}")
    return tmpl["html"].format(**payload), tmpl["text"].format(**payload)
