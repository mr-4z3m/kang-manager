#!/bin/bash

KONG_ADMIN_URL="http://localhost:8001"

# Function to check if Kong is ready
wait_for_kong() {
  echo "Waiting for Kong Admin API..."
  until curl -s -o /dev/null "$KONG_ADMIN_URL"; do
    sleep 2
  done
  echo "Kong Admin API is ready!"
}

# Function to create a service
create_service() {
  local name=$1
  local url=$2
  
  echo "Creating Service: $name ($url)"
  curl -s -X POST "$KONG_ADMIN_URL/services" \
    --data "name=$name" \
    --data "url=$url" \
    | grep -v "unique constraint" # Ignore error if already exists
  echo ""
}

# Function to create a route
create_route() {
  local service_name=$1
  local path=$2
  
  echo "Creating Route for $service_name on $path"
  curl -s -X POST "$KONG_ADMIN_URL/services/$service_name/routes" \
    --data "paths[]=$path" \
    --data "strip_path=false" \
    --data "name=$service_name-route" \
    | grep -v "unique constraint"
  echo ""
}

wait_for_kong

# 1. Auth Service
create_service "auth-service" "http://auth-service:3000"
create_route "auth-service" "/api/v1/auth"

# 2. RBAC Service
create_service "rbac-service" "http://rbac-service:8082"
create_route "rbac-service" "/api/v1/rbac"

# 3. Kong Adapter Service
create_service "kong-adapter-service" "http://kong-adapter-service:8080"
create_route "kong-adapter-service" "/api/v1/kong"

# 4. Activity Log Service
create_service "activity-log-service" "http://activity-log-service:3000"
create_route "activity-log-service" "/api/v1/logs"

# 5. BFF Service
create_service "bff-service" "http://bff-service:8080"
create_route "bff-service" "/api/v1/bff"

# Enable Global CORS Plugin
echo "Enabling Global CORS Plugin..."
curl -s -X POST "$KONG_ADMIN_URL/plugins" \
  --data "name=cors" \
  --data "config.origins=*" \
  --data "config.methods[]=GET" \
  --data "config.methods[]=POST" \
  --data "config.methods[]=PUT" \
  --data "config.methods[]=DELETE" \
  --data "config.methods[]=OPTIONS" \
  --data "config.methods[]=PATCH" \
  --data "config.headers[]=DNT" \
  --data "config.headers[]=User-Agent" \
  --data "config.headers[]=X-Requested-With" \
  --data "config.headers[]=If-Modified-Since" \
  --data "config.headers[]=Cache-Control" \
  --data "config.headers[]=Content-Type" \
  --data "config.headers[]=Range" \
  --data "config.headers[]=Authorization" \
  --data "config.headers[]=X-Kong-Admin-URL" \
  --data "config.headers[]=X-Kong-Admin-Token" \
  --data "config.exposed_headers[]=Content-Length" \
  --data "config.exposed_headers[]=Content-Range" \
  --data "config.credentials=true" \
  --data "config.max_age=3600" \
  | grep -v "unique constraint"
echo ""

echo "Kong configuration completed!"
