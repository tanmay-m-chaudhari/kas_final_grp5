from marshmallow import Schema, fields, validate

VALID_TEMPLATES = {"welcome", "password_reset", "order_confirmation", "notification"}


class SendSchema(Schema):
    recipient = fields.Email(required=True)
    subject = fields.Str(required=True, validate=validate.Length(min=1, max=998))
    template = fields.Str(required=True, validate=validate.OneOf(list(VALID_TEMPLATES)))
    payload = fields.Dict(keys=fields.Str(), load_default={})
