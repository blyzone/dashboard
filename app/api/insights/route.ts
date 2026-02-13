// File: /home/bly/Bureaublad/sfn/dashboard/app/api/insights/route.ts
import { NextRequest } from 'next/server';

const REQUEST_TIMEOUT_MS = 8_000;
const bucket = 'health_data';

function buildFallbackInsights() {
  return [
    {
      time: new Date().toISOString(),
      insight_type: 'info',
      title: 'Daily Insight Pending',
      description: 'Automated insights are still warming up. Fresh analysis appears after the next run.',
      severity: 'info',
      confidence: 0,
      actionable: false,
      metadata: {},
    },
  ];
}

async function fetchWithTimeout(
  input: string,
  init?: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function GET(_request: NextRequest) {
  try {
    const token = process.env.INFLUXDB_TOKEN || process.env.INFLUXDB_V3_ACCESS_TOKEN;
    const url = process.env.INFLUXDB_HOST;
    if (!token || !url) {
      throw new Error('Missing InfluxDB configuration');
    }

    // Check if we should use the Processing Engine API for more advanced insights
    const usePE = process.env.USE_PROCESSING_ENGINE === 'true' || process.env.USE_PROCESSING_ENGINE === '1';
    
    if (usePE) {
      // Use the Processing Engine API for advanced insights
      const peUrl = `${url}/api/v3/engine/insights`;
      const response = await fetchWithTimeout(peUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'get_insights',
          days: 7
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        const peResults = Array.isArray(data?.data) ? data.data : [];
        if (peResults.length > 0) {
          return Response.json(peResults);
        }
      }
    }
    
    // Fallback to direct InfluxDB SQL query
    const sqlQuery = `
      SELECT * FROM personal_insights 
      WHERE time > now() - INTERVAL '7 days'
      ORDER BY time DESC
      LIMIT 50
    `;

    const response = await fetchWithTimeout(`${url}/api/v3/sql?database=${bucket}&q=${encodeURIComponent(sqlQuery)}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    if (response.ok) {
      const results = await response.json();

      // Transform results to match the expected format
interface InfluxDBInsightResult {
  time: string;
  insight_type: string;
  title: string;
  description: string;
  severity?: string;
  confidence?: string | number;
  actionable?: string | boolean;
  meta_data?: string;
}

      const transformedResults = (Array.isArray(results) ? results : []).map((result: InfluxDBInsightResult) => ({
        time: result.time,
        insight_type: result.insight_type,
        title: result.title,
        description: result.description,
        severity: result.severity || 'info',
        confidence: parseFloat(result.confidence?.toString() || '0') || 0,
        actionable: result.actionable === 'true' || result.actionable === true,
        metadata: (() => {
          if (!result.meta_data) return {};
          try {
            return JSON.parse(result.meta_data);
          } catch {
            return {};
          }
        })()
      }));

      if (transformedResults.length > 0) {
        return Response.json(transformedResults);
      }
      return Response.json(buildFallbackInsights());
    } else {
      throw new Error(`Query failed: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error fetching insights:', error);
    return Response.json(buildFallbackInsights());
  }
}
