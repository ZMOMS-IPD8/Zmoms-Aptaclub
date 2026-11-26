import { NextResponse } from "next/server";

const API_BASE = "https://tinhthanhpho.com/api/v1";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { path } = await context.params;

    // Validate endpoint
    const isProvinceEndpoint = path.length === 1 && path[0] === "new-provinces";

    const isWardEndpoint =
      path.length === 3 &&
      path[0] === "new-provinces" &&
      path[2] === "wards" &&
      /^[a-zA-Z0-9_-]+$/.test(path[1]);

    if (!isProvinceEndpoint && !isWardEndpoint) {
      return NextResponse.json(
        { error: "Invalid API endpoint" },
        { status: 400 },
      );
    }

    // Build upstream URL
    const upstreamUrl = new URL(
      `${API_BASE}/${path.map(encodeURIComponent).join("/")}`,
    );

    // Forward pagination parameters
    const searchParams = new URL(request.url).searchParams;

    for (const key of ["limit", "page"]) {
      const value = searchParams.get(key);

      if (value !== null) {
        upstreamUrl.searchParams.set(key, value);
      }
    }

    // Fetch third-party API
    const response = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          error: "Third-party API error",
          status: response.status,
        },
        { status: response.status },
      );
    }

    const data = await response.json();

    return NextResponse.json(data, {
      status: 200,
    });
  } catch (error) {
    console.error("Address Proxy Error:", error);

    return NextResponse.json(
      { error: "Unable to fetch administrative units" },
      { status: 502 },
    );
  }
}
