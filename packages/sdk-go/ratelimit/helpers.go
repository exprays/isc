package ratelimit

func min(a, b int) int {
    if a < b { return a }
    return b
}

// ExportedWildcardMatch exposes wildcardMatch for testing.
func ExportedWildcardMatch(pattern, s string) bool {
    return wildcardMatch(pattern, s)
}
