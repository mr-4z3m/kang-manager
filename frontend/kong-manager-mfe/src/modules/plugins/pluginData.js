export const pluginCategories = [
  {
    title: "Most Popular Plugins",
    plugins: [
      {
        name: "Key Authentication",
        id: "key-auth",
        description: "Add key authentication to your Services",
        icon: "key-auth"
      },
      {
        name: "CORS",
        id: "cors",
        description: "Allow developers to make requests from the browser",
        icon: "cors"
      },
      {
        name: "ACL",
        id: "acl",
        description: "Control which consumers can access Services",
        icon: "acl"
      },
      {
        name: "Rate Limiting",
        id: "rate-limiting",
        description: "Rate-limit how many HTTP requests a developer can make",
        icon: "rate-limiting"
      },
      {
        name: "Basic Authentication",
        id: "basic-auth",
        description: "Add Basic Authentication to your Services",
        icon: "basic-auth"
      },
      {
        name: "OpenID Connect",
        id: "openid-connect",
        description: "Integrate Kong with a third-party OpenID Connect 1.0 Provider",
        icon: "openid-connect"
      },
      {
        name: "Request Transformer",
        id: "request-transformer",
        description: "Use powerful regular expressions, variables and templates to transform API requests",
        icon: "request-transformer"
      },
      {
        name: "JWT",
        id: "jwt",
        description: "Verify and authenticate JSON Web Tokens",
        icon: "jwt"
      }
    ]
  },
  {
    title: "Authentication",
    plugins: [
      {
        name: "Basic Authentication",
        id: "basic-auth",
        description: "Add Basic Authentication to your Services",
        icon: "basic-auth"
      },
      {
        name: "Header Certificate Authentication",
        id: "header-cert-auth",
        description: "Authenticate clients with MTLS certificate passed in header by a WAF or load balancer",
        icon: "header-cert-auth"
      },
      {
        name: "HMAC Authentication",
        id: "hmac-auth",
        description: "Add HMAC Authentication to your Services",
        icon: "hmac-auth"
      },
      {
        name: "JWT",
        id: "jwt",
        description: "Verify and authenticate JSON Web Tokens",
        icon: "jwt"
      },
      {
        name: "JWT Signer",
        id: "jwt-signer",
        description: "Verify and (re-)sign one or two tokens in a request",
        icon: "jwt-signer"
      },
      {
        name: "Key Authentication",
        id: "key-auth",
        description: "Add key authentication to your Services",
        icon: "key-auth"
      },
      {
        name: "Kong JWE Decrypt",
        id: "jwe-decrypt",
        description: "The Kong JWE Decrypt plugin makes it possible to decrypt an inbound token(JWE) in a request.",
        icon: "jwe-decrypt"
      },
      {
        name: "LDAP Authentication",
        id: "ldap-auth",
        description: "Integrate Kong with a LDAP server",
        icon: "ldap-auth"
      },
      {
        name: "LDAP Authentication Advanced",
        id: "ldap-auth-advanced",
        description: "Integrate Kong with a LDAP server",
        icon: "ldap-auth-advanced"
      },
      {
        name: "OAuth 2.0 Introspection",
        id: "oauth2-introspection",
        description: "Integrate Kong with a third-party OAuth 2.0 Authorization Server",
        icon: "oauth-introspection"
      },
      {
        name: "OpenID Connect",
        id: "openid-connect",
        description: "Integrate Kong with a third-party OpenID Connect 1.0 Provider",
        icon: "openid-connect"
      },
      {
        name: "Session",
        id: "session",
        description: "Sessions for Kong authentication",
        icon: "session"
      },
      {
        name: "Upstream OAuth",
        id: "upstream-oauth",
        description: "Configure Kong to obtain a OAuth2 token to consume an upstream API",
        icon: "upstream-oauth"
      }
    ]
  },
  {
    title: "Security",
    plugins: [
      {
        name: "Bot Detection",
        id: "bot-detection",
        description: "Detect and clock bots or custom clients",
        icon: "bot-detection"
      },
      {
        name: "CORS",
        id: "cors",
        description: "Allow developers to make requests from the browser",
        icon: "cors"
      },
      {
        name: "Injection Protection",
        id: "injection-protection",
        description: "Protect against injection attacks by rejecting requests that match common injections patterns.",
        icon: "injection-protection"
      },
      {
        name: "IP Restriction",
        id: "ip-restriction",
        description: "Whitelist or blacklist IPs that can make requests",
        icon: "ip-restriction"
      },
      {
        name: "JSON Threat Protection",
        id: "json-threat-protection",
        description: "Apply size checks on JSON payload and minimize risk of content-level attacks",
        icon: "json-threat-protection"
      },
      {
        name: "OPA",
        id: "opa",
        description: "Authorize requests against Open Policy Agent",
        icon: "opa"
      },
      {
        name: "SAML",
        id: "saml",
        description: "Security Assertion Markup Language (SAML) is an open standard for exchanging authentication and authorization data between an identity provider and a service provider.",
        icon: "saml"
      }
    ]
  },
  {
    title: "Traffic Control",
    plugins: [
      {
        name: "ACL",
        id: "acl",
        description: "Control which consumers can access Services",
        icon: "acl"
      },
      {
        name: "Canary Release",
        id: "canary",
        description: "Methodically roll out software changes to a subset of users",
        icon: "canary"
      },
      {
        name: "Forward Proxy",
        id: "forward-proxy",
        description: "Allow Kong to connect to intermediary transparent HTTP proxies",
        icon: "forward-proxy"
      },
      {
        name: "GraphQL Proxy Caching Advanced",
        id: "graphql-proxy-cache-advanced",
        description: "Cache and serve commonly requested responses in Kong",
        icon: "graphql-proxy-cache-advanced"
      },
      {
        name: "Kafka Consume",
        id: "kafka-consume",
        description: "Consume messages from Kafka topics over HTTP protocols.",
        icon: "kafka-consume"
      },
      {
        name: "Mocking",
        id: "mocking",
        description: "Provide mock endpoints to test your APIs in development against your services",
        icon: "mocking"
      },
      {
        name: "OAS Validation",
        id: "oas-validation",
        description: "Validate HTTP requests and responses based on an API Specification.",
        icon: "oas-validation"
      },
      {
        name: "Proxy Caching",
        id: "proxy-cache",
        description: "Cache and serve commonly requested responses in Kong",
        icon: "proxy-cache"
      },
      {
        name: "Proxy Caching Advanced",
        id: "proxy-cache-advanced",
        description: "Cache and serve commonly requested responses in Kong",
        icon: "proxy-cache-advanced"
      },
      {
        name: "Rate Limiting",
        id: "rate-limiting",
        description: "Rate-limit how many HTTP requests a developer can make",
        icon: "rate-limiting"
      },
      {
        name: "Rate Limiting Advanced",
        id: "rate-limiting-advanced",
        description: "Rate-limit how many HTTP requests a developer can make",
        icon: "rate-limiting-advanced"
      },
      {
        name: "Redirect",
        id: "redirect",
        description: "Redirect incoming requests to a new URL",
        icon: "redirect"
      },
      {
        name: "Request Size Limiting",
        id: "request-size-limiting",
        description: "Block requests with bodies greater than a specific size",
        icon: "request-size-limiting"
      },
      {
        name: "Request Termination",
        id: "request-termination",
        description: "Terminate all requests with a specific response",
        icon: "request-termination"
      },
      {
        name: "Request Validator",
        id: "request-validator",
        description: "Validate requests before they reach their upstream Service.",
        icon: "request-validator"
      },
      {
        name: "Response Rate Limiting",
        id: "response-ratelimiting",
        description: "Rate-Limiting based on a custom response header value",
        icon: "response-ratelimiting"
      },
      {
        name: "Route by Header",
        id: "route-by-header",
        description: "Route requests based on request headers",
        icon: "route-by-header"
      },
      {
        name: "Service Protection",
        id: "service-protection",
        description: "Prevent abuse and protect services with absolute limits on the number of requests reaching the service.",
        icon: "service-protection"
      },
      {
        name: "Solace Consume",
        id: "solace-consume",
        description: "Consume messages from Solace and make them available through HTTP endpoints.",
        icon: "solace-consume"
      },
      {
        name: "Standard Webhooks",
        id: "standard-webhooks",
        description: "Validate incoming webhooks adhere to the Standard Webhooks specification, to which Kong is a contributor",
        icon: "standard-webhooks"
      },
      {
        name: "Upstream Timeout",
        id: "upstream-timeout",
        description: "Configure read, send and connect timeouts to an upstream",
        icon: "upstream-timeout"
      },
      {
        name: "WebSocket Size Limit",
        id: "websocket-size-limit",
        description: "Allows operators to specify a maximum size for incoming WebSocket messages",
        icon: "websocket-size-limit"
      },
      {
        name: "WebSocket Validator",
        id: "websocket-validator",
        description: "Validate individual WebSocket messages against to a user-specified schema before proxying them",
        icon: "websocket-validator"
      },
      {
        name: "XML Threat Protection",
        id: "xml-threat-protection",
        description: "Reduce the risk of XML attacks by checking the structure of XML payloads.",
        icon: "xml-threat-protection"
      }
    ]
  },
  {
    title: "Serverless",
    plugins: [
      {
        name: "AWS Lambda",
        id: "aws-lambda",
        description: "Invoke and manage AWS Lambda functions from Kong",
        icon: "aws-lambda"
      },
      {
        name: "Azure Functions",
        id: "azure-functions",
        description: "Invoke Azure functions",
        icon: "azure-functions"
      },
      {
        name: "Kong Functions (Post-Plugins)",
        id: "post-function",
        description: "Add and manage custom lua functions to run after other plugins",
        icon: "post-functions"
      },
      {
        name: "Kong Functions (Pre-Plugins)",
        id: "pre-function",
        description: "Add and manage custom lua functions to run before other plugins",
        icon: "pre-functions"
      }
    ]
  },
  {
    title: "Analytics & Monitoring",
    plugins: [
      {
        name: "Datadog",
        id: "datadog",
        description: "Visualize metrics on Datadog",
        icon: "datadog"
      },
      {
        name: "OpenTelemetry",
        id: "opentelemetry",
        description: "Propagate distributed tracing spans and report low-level spans to a OTLP-compatible server",
        icon: "opentelemetry"
      },
      {
        name: "StatsD",
        id: "statsd",
        description: "Send request and response logs to StatsD",
        icon: "statsd"
      },
      {
        name: "StatsD Advanced",
        id: "statsd-advanced",
        description: "Send traffic and Kong performance metrics to StatsD",
        icon: "statsd-advanced"
      },
      {
        name: "Zipkin",
        id: "zipkin",
        description: "Propagate zipkin spans and report spans to a zipkin server",
        icon: "zipkin"
      }
    ]
  },
  {
    title: "Transformations",
    plugins: [
      {
        name: "Confluent",
        id: "confluent",
        description: "Streamlines integration with Confluent Cloud and transforms requests into messages published to a Confluent topic.",
        icon: "confluent"
      },
      {
        name: "Confluent Consume",
        id: "confluent-consume",
        description: "Consume messages from Confluent Kafka topics over HTTP protocols",
        icon: "confluent-consume"
      },
      {
        name: "Correlation ID",
        id: "correlation-id",
        description: "Correlate requests and responses using a unique ID",
        icon: "correlation-id"
      },
      {
        name: "Datakit",
        id: "datakit",
        description: "Datakit is a workflow engine for working with external APIs.",
        icon: "datakit"
      },
      {
        name: "DeGraphQL",
        id: "de-graphql",
        description: "Transform a GraphQL upstream into a REST API",
        icon: "de-graphql"
      },
      {
        name: "Exit Transformer",
        id: "exit-transformer",
        description: "Customize Kong exit responses sent downstream",
        icon: "exit-transformer"
      },
      {
        name: "gRPC Gateway",
        id: "grpc-gateway",
        description: "Access gRPC services through HTTP REST",
        icon: "grpc-gateway"
      },
      {
        name: "gRPC Web",
        id: "grpc-web",
        description: "Allow browser clients to call gRPC services",
        icon: "grpc-web"
      },
      {
        name: "jq",
        id: "jq",
        description: "Transform JSON objects included in API requests or responses using jq programs",
        icon: "jq"
      },
      {
        name: "Kafka Upstream",
        id: "kafka-upstream",
        description: "Transform requests into Kafka messages in a topic",
        icon: "kafka-upstream"
      },
      {
        name: "Request Callout",
        id: "request-callout",
        description: "Callout to third party APIs as part of request processing.",
        icon: "request-callout"
      },
      {
        name: "Request Transformer",
        id: "request-transformer",
        description: "Modify the request before hitting the upstream server",
        icon: "request-transformer"
      },
      {
        name: "Request Transformer Advanced",
        id: "request-transformer-advanced",
        description: "Use powerful regular expressions, variables and templates to transform API requests",
        icon: "request-transformer-advanced"
      },
      {
        name: "Response Transformer",
        id: "response-transformer",
        description: "Modify the upstream response before returning it to the client",
        icon: "response-transformer"
      },
      {
        name: "Response Transformer Advanced",
        id: "response-transformer-advanced",
        description: "Transform the response sent by the upstream server on the fly on Kong, before returning the response to the client.",
        icon: "response-transformer-advanced"
      },
      {
        name: "Route Transformer Advanced",
        id: "route-transformer-advanced",
        description: "Transforms the routing on the fly in Kong, changing the upstream server/port/path to hit",
        icon: "route-transformer-advanced"
      },
      {
        name: "Solace Upstream",
        id: "solace-upstream",
        description: "Transform requests into Solace messages in a Solace queue or topic.",
        icon: "solace-upstream"
      }
    ]
  },
  {
    title: "Logging",
    plugins: [
      {
        name: "HTTP Log",
        id: "http-log",
        description: "Send request and response logs to an HTTP server",
        icon: "http-log"
      },
      {
        name: "Kafka Log",
        id: "kafka-log",
        description: "Publish request and response logs to a Kafka topic",
        icon: "kafka-log"
      },
      {
        name: "Loggly",
        id: "loggly",
        description: "Send request and response logs to Loggly",
        icon: "loggly"
      },
      {
        name: "Solace Log",
        id: "solace-log",
        description: "Publish request and response logs to a Solace topic.",
        icon: "solace-log"
      },
      {
        name: "TCP Log",
        id: "tcp-log",
        description: "Send request and response logs to a TCP server",
        icon: "tcp-log"
      },
      {
        name: "UDP Log",
        id: "udp-log",
        description: "Send request and response logs to a UDP server",
        icon: "udp-log"
      }
    ]
  },
  {
    title: "AI",
    plugins: [
      {
        name: "AI AWS GuardRails",
        id: "ai-aws-guardrails",
        description: "The AI AWS GuardRails enables enforcement of introspection with the AWS GuardRails service for all request...",
        icon: "ai-aws-guardrails"
      },
      {
        name: "AI Azure Content Safety",
        id: "ai-azure-content-safety",
        description: "Allows checking and auditing of AI-Proxy plugin messages, using Azure Cognitive Services, before proxying to upstream...",
        icon: "ai-azure-content-safety"
      },
      {
        name: "AI GCP Model Armor",
        id: "ai-gcp-model-armor",
        description: "Audit and validate AI Proxy messages with Google Cloud Model Armor before forwarding them to an upstream LLM.",
        icon: "ai-gcp-model-armor"
      },
      {
        name: "AI LLM Judge",
        id: "ai-llm-judge",
        description: "Evaluate LLM responses with an external LLM service and use accuracy scores to drive dynamic load balancing for...",
        icon: "ai-llm-judge"
      },
      {
        name: "AI MCP OAuth2",
        id: "ai-mcp-oauth2",
        description: "Secure MCP server access with OAuth2 authentication.",
        icon: "ai-mcp-oauth2"
      },
      {
        name: "AI MCP Proxy",
        id: "ai-mcp-proxy",
        description: "Convert APIs into MCP tools, proxy MCP servers, expose multiple MCP tools, and observe MCP traffic in real time.",
        icon: "ai-mcp-proxy"
      },
      {
        name: "AI Prompt Compressor",
        id: "ai-prompt-compressor",
        description: "The AI Prompt Compressor reduces costs associated with LLMs by compressing prompts.",
        icon: "ai-prompt-compressor"
      },
      {
        name: "AI Prompt Decorator",
        id: "ai-prompt-decorator",
        description: "Prepend and append chat prompts to AI Proxy plugin LLM requests.",
        icon: "ai-prompt-decorator"
      },
      {
        name: "AI Prompt Guard",
        id: "ai-prompt-guard",
        description: "Define a set of valid, and a set of invalid, regular expression patterns when calling LLM models with the AI Proxy plugin.",
        icon: "ai-prompt-guard"
      },
      {
        name: "AI Prompt Template",
        id: "ai-prompt-template",
        description: "Define a set of templates, containing string variable placeholders, that can be consumed by users when used with the...",
        icon: "ai-prompt-template"
      },
      {
        name: "AI Proxy",
        id: "ai-proxy",
        description: "Directly call a configured LLM, with mediated security and tuning parameters, and using standardised Kong request a...",
        icon: "ai-proxy"
      },
      {
        name: "AI Proxy Advanced",
        id: "ai-proxy-advanced",
        description: "Route across different LLMs and models using advanced load balancing algorithms, including semantic routing.",
        icon: "ai-proxy-advanced"
      },
      {
        name: "AI RAG Injector",
        id: "ai-rag-injector",
        description: "Attach contextual knowledge from vector databases with flexible template to LLM prompts.",
        icon: "ai-rag-injector"
      },
      {
        name: "AI Rate Limiting Advanced",
        id: "ai-rate-limiting-advanced",
        description: "Provides rate limiting for the providers used by any AI plugins.",
        icon: "ai-rate-limiting-advanced"
      },
      {
        name: "AI Request Transformer",
        id: "ai-request-transformer",
        description: "Use an LLM to transform API request from a user, before sending to the upstream service.",
        icon: "ai-request-transformer"
      },
      {
        name: "AI Response Transformer",
        id: "ai-response-transformer",
        description: "Use an LLM to transform API responses from the upstream service, before returning to the user.",
        icon: "ai-response-transformer"
      },
      {
        name: "AI Sanitizer",
        id: "ai-sanitizer",
        description: "Sanitize prompts and responses to/from LLMs.",
        icon: "ai-sanitizer"
      },
      {
        name: "AI Semantic Cache",
        id: "ai-semantic-cache",
        description: "Cache LLM responses based on semantic similarity.",
        icon: "ai-semantic-cache"
      },
      {
        name: "AI Semantic Prompt Guard",
        id: "ai-semantic-prompt-guard",
        description: "Guard against malicious prompts using semantic analysis.",
        icon: "ai-semantic-prompt-guard"
      },
      {
        name: "AI Semantic Response Guard",
        id: "ai-semantic-response-guard",
        description: "Guard against malicious responses using semantic analysis.",
        icon: "ai-semantic-response-guard"
      }
    ]
  }
];

export const getPluginDisplayName = (id) => {
  for (const category of pluginCategories) {
    const plugin = category.plugins.find(p => p.id === id);
    if (plugin) {
      return plugin.name;
    }
  }
  return id;
};

