-- User Tracking Triggers and Functions
-- This file sets up automatic tracking for user sessions, devices, and activities

-- Function to create/update user session on login
CREATE OR REPLACE FUNCTION create_user_session()
RETURNS TRIGGER AS $$
DECLARE
  session_id TEXT;
  ip_addr TEXT;
  user_agent_str TEXT;
BEGIN
  -- Extract IP and user agent from request headers (if available)
  ip_addr := current_setting('request.headers', true)::json->>'x-forwarded-for';
  user_agent_str := current_setting('request.headers', true)::json->>'user-agent';
  
  -- Create new session
  INSERT INTO user_sessions (
    id,
    user_id,
    ip_address,
    user_agent,
    is_active,
    login_at,
    last_activity_at
  ) VALUES (
    gen_random_uuid()::text,
    NEW.id,
    COALESCE(ip_addr, '0.0.0.0'),
    user_agent_str,
    true,
    NOW(),
    NOW()
  )
  RETURNING id INTO session_id;
  
  -- Log the login activity
  INSERT INTO user_activity_logs (
    id,
    user_id,
    session_id,
    action,
    ip_address,
    user_agent,
    created_at
  ) VALUES (
    gen_random_uuid()::text,
    NEW.id,
    session_id,
    'login',
    COALESCE(ip_addr, '0.0.0.0'),
    user_agent_str,
    NOW()
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log user activity
CREATE OR REPLACE FUNCTION log_user_activity()
RETURNS TRIGGER AS $$
DECLARE
  action_name TEXT;
  resource_type TEXT;
BEGIN
  -- Determine action based on operation
  IF TG_OP = 'INSERT' THEN
    action_name := TG_TABLE_NAME || '_created';
  ELSIF TG_OP = 'UPDATE' THEN
    action_name := TG_TABLE_NAME || '_updated';
  ELSIF TG_OP = 'DELETE' THEN
    action_name := TG_TABLE_NAME || '_deleted';
  END IF;
  
  resource_type := TG_TABLE_NAME;
  
  -- Log the activity
  INSERT INTO user_activity_logs (
    id,
    user_id,
    action,
    resource,
    resource_id,
    created_at
  ) VALUES (
    gen_random_uuid()::text,
    COALESCE(NEW.user_id, OLD.user_id),
    action_name,
    resource_type,
    COALESCE(NEW.id, OLD.id),
    NOW()
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to track IP addresses
CREATE OR REPLACE FUNCTION track_ip_address()
RETURNS TRIGGER AS $$
DECLARE
  ip_addr TEXT;
BEGIN
  ip_addr := NEW.ip_address;
  
  IF ip_addr IS NOT NULL AND ip_addr != '0.0.0.0' THEN
    -- Insert or update IP address log
    INSERT INTO ip_address_logs (
      id,
      user_id,
      ip_address,
      first_seen_at,
      last_seen_at,
      access_count
    ) VALUES (
      gen_random_uuid()::text,
      NEW.user_id,
      ip_addr,
      NOW(),
      NOW(),
      1
    )
    ON CONFLICT (user_id, ip_address) 
    DO UPDATE SET
      last_seen_at = NOW(),
      access_count = ip_address_logs.access_count + 1;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update session activity
CREATE OR REPLACE FUNCTION update_session_activity()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id TEXT;
BEGIN
  -- Get user_id from chats table using chat_id
  SELECT user_id INTO v_user_id FROM chats WHERE id = NEW.chat_id;

  IF v_user_id IS NOT NULL THEN
    -- Update last activity timestamp for active session
    UPDATE user_sessions
    SET last_activity_at = NOW()
    WHERE user_id = v_user_id
      AND is_active = true
      AND login_at >= NOW() - INTERVAL '24 hours';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for chat creation activity
DROP TRIGGER IF EXISTS log_chat_activity ON chats;
CREATE TRIGGER log_chat_activity
  AFTER INSERT OR UPDATE OR DELETE ON chats
  FOR EACH ROW
  EXECUTE FUNCTION log_user_activity();

-- Trigger for message creation activity
DROP TRIGGER IF EXISTS log_message_activity ON messages;
CREATE TRIGGER log_message_activity
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_session_activity();

-- Trigger for IP tracking on session creation
DROP TRIGGER IF EXISTS track_session_ip ON user_sessions;
CREATE TRIGGER track_session_ip
  AFTER INSERT ON user_sessions
  FOR EACH ROW
  EXECUTE FUNCTION track_ip_address();

-- Function to close inactive sessions (run periodically)
CREATE OR REPLACE FUNCTION close_inactive_sessions()
RETURNS void AS $$
BEGIN
  UPDATE user_sessions
  SET 
    is_active = false,
    logout_at = last_activity_at
  WHERE is_active = true
    AND last_activity_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's active session count
CREATE OR REPLACE FUNCTION get_active_session_count(p_user_id TEXT)
RETURNS INTEGER AS $$
DECLARE
  session_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO session_count
  FROM user_sessions
  WHERE user_id = p_user_id
    AND is_active = true
    AND login_at >= NOW() - INTERVAL '24 hours';
  
  RETURN session_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's recent activity
CREATE OR REPLACE FUNCTION get_user_recent_activity(
  p_user_id TEXT,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  action TEXT,
  resource TEXT,
  resource_id TEXT,
  created_at TIMESTAMP,
  ip_address TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ual.action,
    ual.resource,
    ual.resource_id,
    ual.created_at,
    ual.ip_address
  FROM user_activity_logs ual
  WHERE ual.user_id = p_user_id
  ORDER BY ual.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
