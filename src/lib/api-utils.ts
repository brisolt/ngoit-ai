/**
 * Utility functions for making API requests
 */

import { toast } from "@/hooks/use-toast";

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

/**
 * Common error handling for API responses
 * @param response The response object from fetch
 * @returns The parsed JSON response if successful
 * @throws Error if the response is not OK
 */
export async function handleApiResponse<T = any>(response: Response): Promise<T> {
  if (!response.ok) {
    // Try to get detailed error information
    try {
      const errorData = await response.json();
      const errorMessage = errorData.error || `Error: ${response.status} ${response.statusText}`;
      throw new Error(errorMessage);
    } catch (jsonError) {
      // If the error response is not valid JSON, use a generic error message
      throw new Error(`Error: ${response.status} ${response.statusText}`);
    }
  }

  // Return the parsed JSON response for successful requests
  return await response.json() as T;
}

/**
 * Handles API errors with consistent error messages and optional toast notifications
 * @param error The error object thrown by the API call
 * @param showToast Whether to show a toast notification
 * @param customMessage Optional custom error message to display
 */
export function handleApiError(
  error: unknown,
  showToast = true,
  customMessage = "Something went wrong. Please try again."
): void {
  // Extract error message
  const errorMessage = error instanceof Error ? error.message : customMessage;

  // Display toast notification if requested
  if (showToast) {
    toast({
      title: "Error",
      description: errorMessage,
      variant: "destructive",
    });
  }

  // Log the error for debugging (not visible to users)
  console.error("API Error:", error);
}

/**
 * Generic function to make API requests with retry logic
 * @param url The API endpoint URL
 * @param options The fetch options
 * @param retries Number of retries (default: 3)
 * @param retryDelay Delay between retries in ms (default: 500)
 * @returns The parsed JSON response
 */
export async function fetchWithRetry<T = any>(
  url: string,
  options: RequestInit = {},
  retries = 3,
  retryDelay = 500
): Promise<T> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    return await handleApiResponse<T>(response);
  } catch (error) {
    if (retries > 0) {
      // Wait for the specified delay
      await new Promise(resolve => setTimeout(resolve, retryDelay));

      // Exponential backoff for retry delay
      const nextRetryDelay = retryDelay * 2;

      // Retry the request with one fewer retry
      return fetchWithRetry<T>(url, options, retries - 1, nextRetryDelay);
    }

    // If we're out of retries, throw the error
    throw error;
  }
}

/**
 * Send form data to the API with automatic error handling
 * @param url The API endpoint URL
 * @param data The form data to send
 * @param method The HTTP method (default: POST)
 * @returns The parsed JSON response
 */
export async function submitForm<T = any, D = any>(
  url: string,
  data: D,
  method: "POST" | "PUT" | "PATCH" = "POST"
): Promise<T> {
  try {
    return await fetchWithRetry<T>(url, {
      method,
      body: JSON.stringify(data),
    });
  } catch (error) {
    handleApiError(error);
    throw error;
  }
}

/**
 * Safely parse JSON with a default value if parsing fails
 * @param jsonString The JSON string to parse
 * @param defaultValue The default value to return if parsing fails
 * @returns The parsed JSON or the default value
 */
export function safeParseJson<T = any>(jsonString: string | null | undefined, defaultValue: T): T {
  if (!jsonString) return defaultValue;

  try {
    return JSON.parse(jsonString) as T;
  } catch (error) {
    return defaultValue;
  }
}

/**
 * Format a date string for display
 * @param dateString The date string to format
 * @param format The format to use (default: simple)
 * @returns The formatted date string
 */
export function formatDate(dateString: string | Date, format: 'simple' | 'full' = 'simple'): string {
  try {
    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
      return ''; // Invalid date
    }

    if (format === 'simple') {
      return date.toLocaleDateString();
    } else {
      return date.toLocaleString();
    }
  } catch (error) {
    return '';
  }
}

/**
 * Makes a GET request to the API with authentication
 */
export async function apiGet<T>(url: string): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies for auth
    });

    if (!response.ok) {
      // If we get a 401, the user is not authenticated
      if (response.status === 401) {
        // Redirect to login
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return { error: 'Authentication required' };
      }

      const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response' }));
      return { error: errorData.error || `Request failed with status ${response.status}` };
    }

    const data = await response.json();
    return { data };
  } catch (err) {
    console.error('API request error:', err);
    return { error: err instanceof Error ? err.message : 'An unexpected error occurred' };
  }
}

/**
 * Makes a POST request to the API with authentication
 */
export async function apiPost<T, D extends Record<string, unknown>>(url: string, body: D): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies for auth
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      // If we get a 401, the user is not authenticated
      if (response.status === 401) {
        // Redirect to login
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return { error: 'Authentication required' };
      }

      const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response' }));
      return { error: errorData.error || `Request failed with status ${response.status}` };
    }

    const data = await response.json();
    return { data };
  } catch (err) {
    console.error('API request error:', err);
    return { error: err instanceof Error ? err.message : 'An unexpected error occurred' };
  }
}

/**
 * Makes a PUT request to the API with authentication
 */
export async function apiPut<T, D extends Record<string, unknown>>(url: string, body: D): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies for auth
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      // If we get a 401, the user is not authenticated
      if (response.status === 401) {
        // Redirect to login
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return { error: 'Authentication required' };
      }

      const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response' }));
      return { error: errorData.error || `Request failed with status ${response.status}` };
    }

    const data = await response.json();
    return { data };
  } catch (err) {
    console.error('API request error:', err);
    return { error: err instanceof Error ? err.message : 'An unexpected error occurred' };
  }
}

/**
 * Makes a PATCH request to the API with authentication
 */
export async function apiPatch<T, D extends Record<string, unknown>>(url: string, body: D): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies for auth
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      // If we get a 401, the user is not authenticated
      if (response.status === 401) {
        // Redirect to login
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return { error: 'Authentication required' };
      }

      const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response' }));
      return { error: errorData.error || `Request failed with status ${response.status}` };
    }

    const data = await response.json();
    return { data };
  } catch (err) {
    console.error('API request error:', err);
    return { error: err instanceof Error ? err.message : 'An unexpected error occurred' };
  }
}

/**
 * Makes a DELETE request to the API with authentication
 */
export async function apiDelete<T>(url: string): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies for auth
      body: JSON.stringify({}), // Some servers require a body even for DELETE
    });

    if (!response.ok) {
      // If we get a 401, the user is not authenticated
      if (response.status === 401) {
        // Redirect to login
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return { error: 'Authentication required' };
      }

      const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response' }));
      return { error: errorData.error || `Request failed with status ${response.status}` };
    }

    const data = await response.json();
    return { data };
  } catch (err) {
    console.error('API request error:', err);
    return { error: err instanceof Error ? err.message : 'An unexpected error occurred' };
  }
}