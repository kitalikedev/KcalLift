package domain

import (
	"reflect"
	"testing"
)

func TestStringListValueAndScan(t *testing.T) {
	t.Run("round trip multiple values", func(t *testing.T) {
		orig := StringList{"read:profile", "write:meals", `with"quote`}
		val, err := orig.Value()
		if err != nil {
			t.Fatalf("Value() failed: %v", err)
		}
		var decoded StringList
		if err := decoded.Scan(val); err != nil {
			t.Fatalf("Scan() failed: %v", err)
		}
		if !reflect.DeepEqual(orig, decoded) {
			t.Fatalf("expected %v, got %v", orig, decoded)
		}
	})

	t.Run("empty and nil handling", func(t *testing.T) {
		var empty StringList
		val, err := empty.Value()
		if err != nil || val != "{}" {
			t.Fatalf("expected '{}', got %v (err=%v)", val, err)
		}
		if err := empty.Scan(nil); err != nil || len(empty) != 0 {
			t.Fatalf("expected empty slice on nil scan, got %v (err=%v)", empty, err)
		}
		if err := empty.Scan([]byte("{}")); err != nil || len(empty) != 0 {
			t.Fatalf("expected empty slice on '{}', got %v (err=%v)", empty, err)
		}
	})

	t.Run("invalid literal returns error", func(t *testing.T) {
		var s StringList
		if err := s.Scan("not-an-array"); err == nil {
			t.Fatalf("expected error on invalid text[] literal")
		}
		if err := s.Scan(12345); err == nil {
			t.Fatalf("expected error on unsupported type")
		}
	})
}
