// Match the backend TurnInput contract. User input counts Unicode code points;
// persisted assistant text uses the SQL Server UTF-16 storage guard.
export const MAX_MESSAGE_CHARACTERS = 16000;
export const MAX_REPLY_UTF16_UNITS = 65536;
