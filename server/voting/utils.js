export function ok(res, data = null) {
  return res.json({ ok: true, data });
}

export function fail(res, code, message, status = 400) {
  return res.status(status).json({
    ok: false,
    error: { code, message },
  });
}

export function parseWithSchema(schema, payload) {
  try {
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues.map((issue) => issue.message).join('; '),
      };
    }
    return {
      ok: true,
      data: parsed.data,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Schema parsing failed',
    };
  }
}

export function nowIso() {
  return new Date().toISOString();
}
