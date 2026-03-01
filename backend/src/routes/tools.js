/**
 * MetaShift – tool execution API. POST /api/tools/execute { tool_name, params } -> { ok, result }
 */

import { Router } from 'express';
import { executeTool } from '../tools/runtime.js';
import { listTools } from '../tools/registry.js';

const router = Router();

router.post('/execute', async (req, res) => {
  try {
    const { tool_name: toolName, params } = req.body ?? {};
    if (!toolName || typeof toolName !== 'string') {
      return res.status(400).json({
        app: 'MetaShift',
        ok: false,
        error: 'Missing or invalid tool_name',
      });
    }
    const out = await executeTool(toolName, params ?? {});
    if (!out.ok) {
      return res.status(400).json({
        app: 'MetaShift',
        ok: false,
        error: out.error ?? 'Tool execution failed',
      });
    }
    return res.json({
      app: 'MetaShift',
      ok: true,
      result: out.result,
    });
  } catch (err) {
    console.error('[tools] execute error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      ok: false,
      error: err.message ?? 'Internal server error',
    });
  }
});

router.get('/list', (_req, res) => {
  try {
    const tools = listTools();
    return res.json({ app: 'MetaShift', tools });
  } catch (err) {
    return res.status(500).json({ app: 'MetaShift', tools: [], error: err.message });
  }
});

export default router;
