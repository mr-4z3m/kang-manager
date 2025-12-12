#!/bin/bash

# Configuration
AUTH_SERVICE_URL="http://localhost:8081/api/v1/auth"
RBAC_SERVICE_URL="http://localhost:8082/api/v1/rbac"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="password" # Assuming default or known password
ADMIN_EMAIL="admin@example.com"

echo "Starting RBAC Setup..."

# 1. Login as Bootstrap User (manually inserted)
BOOTSTRAP_USER="bootstrap_user"
BOOTSTRAP_PASS="password"

echo "Logging in as bootstrap user..."
LOGIN_RESPONSE=$(curl -s -X POST "$AUTH_SERVICE_URL/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\": \"$BOOTSTRAP_USER\", \"password\": \"$BOOTSTRAP_PASS\"}")

echo "Login Response: $LOGIN_RESPONSE"

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "Failed to authenticate as bootstrap user. Exiting."
  exit 1
fi

echo "Authenticated as bootstrap user."

# 2. Create Admin Role
echo "Creating 'admin' role..."
curl -s -X POST "$RBAC_SERVICE_URL/roles" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "admin",
    "description": "Administrator with full access",
    "permissions": ["*"]
  }'

# 3. Get Admin User ID (if exists)
echo "Fetching users to find 'admin'..."
USERS_RESPONSE=$(curl -s -X GET "$AUTH_SERVICE_URL/users" -H "Authorization: Bearer $TOKEN")

# Extract ID for username 'admin'
# Assuming response structure: {"data": [{"id": "...", "username": "admin"}, ...]}
# Using python for reliable parsing
ADMIN_USER_ID=""
if command -v python3 &> /dev/null; then
    ADMIN_USER_ID=$(echo $USERS_RESPONSE | python3 -c "import sys, json; 
try:
    data = json.load(sys.stdin)['data']
    admin = next((u for u in data if u['username'] == 'admin'), None)
    if admin: print(admin['id'])
except: pass")
fi

if [ -z "$ADMIN_USER_ID" ]; then
    echo "User 'admin' not found. Assigning role to 'superadmin' instead."
    ADMIN_USER_ID=$(curl -s -X GET "$AUTH_SERVICE_URL/me" -H "Authorization: Bearer $TOKEN" | grep -o '"id":"[^"]*' | cut -d'"' -f4)
else
    echo "Found 'admin' user ID: $ADMIN_USER_ID"
fi

# 4. Create User Role (optional but good practice)
echo "Creating 'user' role..."
curl -s -X POST "$RBAC_SERVICE_URL/roles" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "user",
    "description": "Standard user",
    "permissions": ["read"]
  }'

# 5. Assign Admin Role to User
echo "Assigning 'admin' role to user $ADMIN_USER_ID..."
# First, we need the Role ID for 'admin'
ROLES_RESPONSE=$(curl -s -X GET "$RBAC_SERVICE_URL/roles")
ADMIN_ROLE_ID=$(echo $ROLES_RESPONSE | grep -o '"id":"[^"]*","name":"admin"' | cut -d'"' -f4)

if [ -z "$ADMIN_ROLE_ID" ]; then
    # Fallback: try to parse simpler if json structure varies or use jq if available (but assuming no jq)
    # Let's assume the response structure is {"data": {"roles": [{"id": "...", "name": "admin"}]}}
    # Since we can't easily parse JSON with grep/cut reliably without jq, let's try a python one-liner if python3 is available
    if command -v python3 &> /dev/null; then
        ADMIN_ROLE_ID=$(echo $ROLES_RESPONSE | python3 -c "import sys, json; 
try:
    data = json.load(sys.stdin)['data']['roles']
    role = next((r for r in data if r['name'] == 'admin'), None)
    if role: print(role['id'])
except: pass")
    fi
fi

if [ -z "$ADMIN_ROLE_ID" ]; then
  echo "Could not find admin role ID. Please install jq or python3, or check the rbac service response."
  echo "Response: $ROLES_RESPONSE"
  exit 1
fi

echo "Admin Role ID: $ADMIN_ROLE_ID"

curl -s -X POST "$RBAC_SERVICE_URL/users/$ADMIN_USER_ID/roles" \
  -H "Content-Type: application/json" \
  -d "{\"role_ids\": [\"$ADMIN_ROLE_ID\"]}"

echo ""
echo "RBAC Setup Complete!"
