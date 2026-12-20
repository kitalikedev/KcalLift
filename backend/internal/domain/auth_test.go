package domain

import "testing"

func TestSanitizeTextAndEmail(t *testing.T) {
	if got := SanitizeText("  <script>alert(1)</script>Beef Pho\x00  "); got != "alert(1)Beef Pho" {
		t.Fatalf("unexpected sanitized text: %q", got)
	}
	if got := NormalizeEmail("  Alex@KcalLift.APP "); got != "alex@kcallift.app" {
		t.Fatalf("unexpected normalized email: %q", got)
	}
}
