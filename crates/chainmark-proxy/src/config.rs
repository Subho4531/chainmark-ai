use std::env;

#[derive(Debug, Clone)]
pub struct ProxyConfig {
    pub host: String,
    pub port: u16,
    pub upstream_openai_url: String,
    pub upstream_anthropic_url: String,
    pub upstream_mcp_url: String,
    pub vault_master_key: [u8; 32],
    pub fail_closed: bool,
    pub database_url: Option<String>,
    pub cloud_url: Option<String>,
    pub cloud_api_token: Option<String>,
    pub provider_name: Option<String>,
    pub provider_api_keys: Vec<String>,
    pub provider_base_url: Option<String>,
    pub provider_model_name: Option<String>,
}

fn parse_api_keys(raw: &str) -> Vec<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Vec::new();
    }
    if trimmed.starts_with('[') {
        if let Ok(list) = serde_json::from_str::<Vec<String>>(trimmed) {
            return list
                .into_iter()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
        }
    }
    trimmed
        .split(',')
        .map(|s| s.trim().trim_matches('"').trim_matches('\'').to_string())
        .filter(|s| !s.is_empty())
        .collect()
}

impl ProxyConfig {
    /// Reads configuration from environment variables (loading `.env` if present).
    pub fn from_env() -> Self {
        let _ = dotenvy::dotenv();

        let host = env::var("CHAINMARK_HOST")
            .or_else(|_| env::var("HOST"))
            .unwrap_or_else(|_| "0.0.0.0".to_string());
        let port: u16 = env::var("CHAINMARK_PORT")
            .or_else(|_| env::var("PORT"))
            .ok()
            .and_then(|p| p.parse().ok())
            .unwrap_or(8000);

        let upstream_openai_url = env::var("CHAINMARK_UPSTREAM_OPENAI_URL")
            .unwrap_or_else(|_| "https://api.openai.com/v1".to_string());

        let upstream_anthropic_url = env::var("CHAINMARK_UPSTREAM_ANTHROPIC_URL")
            .unwrap_or_else(|_| "https://api.anthropic.com/v1".to_string());

        let upstream_mcp_url = env::var("CHAINMARK_UPSTREAM_MCP_URL")
            .unwrap_or_else(|_| "http://localhost:3000".to_string());

        let key_hex = env::var("CHAINMARK_VAULT_MASTER_KEY")
            .or_else(|_| env::var("CHAINMARK_MASTER_KEY"))
            .unwrap_or_default();
        let mut key = [42u8; 32];
        if let Ok(bytes) = hex::decode(key_hex.trim()) {
            if bytes.len() == 32 {
                key.copy_from_slice(&bytes);
            }
        }

        let fail_closed = env::var("FAIL_CLOSED")
            .or_else(|_| env::var("CHAINMARK_FAIL_CLOSED"))
            .map(|v| v.to_ascii_lowercase() != "false")
            .unwrap_or(true);

        let database_url = env::var("DATABASE_URL")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let cloud_url = env::var("CHAINMARK_CLOUD_URL")
            .ok()
            .map(|s| s.trim().trim_end_matches('/').to_string())
            .filter(|s| !s.is_empty());

        let cloud_api_token = env::var("CHAINMARK_API_TOKEN")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let provider_name = env::var("PROVIDER_NAME")
            .ok()
            .map(|s| s.trim().to_ascii_lowercase())
            .filter(|s| !s.is_empty());

        let provider_api_keys = env::var("PROVIDER_API_KEY")
            .ok()
            .map(|s| parse_api_keys(&s))
            .unwrap_or_default();

        let provider_base_url = env::var("PROVIDER_BASE_URL")
            .ok()
            .map(|s| s.trim().trim_end_matches('/').to_string())
            .filter(|s| !s.is_empty());

        let provider_model_name = env::var("PROVIDER_MODEL_NAME")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        Self {
            host,
            port,
            upstream_openai_url,
            upstream_anthropic_url,
            upstream_mcp_url,
            vault_master_key: key,
            fail_closed,
            database_url,
            cloud_url,
            cloud_api_token,
            provider_name,
            provider_api_keys,
            provider_base_url,
            provider_model_name,
        }
    }

    pub fn primary_provider_key(&self) -> Option<&str> {
        self.provider_api_keys.first().map(|s| s.as_str())
    }
}

impl Default for ProxyConfig {
    /// Returns in-memory test-friendly defaults without connecting to external DB unless explicitly provided.
    fn default() -> Self {
        Self {
            host: "0.0.0.0".to_string(),
            port: 8000,
            upstream_openai_url: "https://api.openai.com/v1".to_string(),
            upstream_anthropic_url: "https://api.anthropic.com/v1".to_string(),
            upstream_mcp_url: "http://localhost:3000".to_string(),
            vault_master_key: [42u8; 32],
            fail_closed: true,
            database_url: None,
            cloud_url: None,
            cloud_api_token: None,
            provider_name: None,
            provider_api_keys: Vec::new(),
            provider_base_url: None,
            provider_model_name: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::parse_api_keys;

    #[test]
    fn test_parse_api_keys_single_and_list() {
        assert_eq!(parse_api_keys("sk-one"), vec!["sk-one"]);
        assert_eq!(parse_api_keys("k1, k2"), vec!["k1", "k2"]);
        assert_eq!(parse_api_keys("[\"a\",\"b\"]"), vec!["a", "b"]);
        assert!(parse_api_keys("   ").is_empty());
    }
}
