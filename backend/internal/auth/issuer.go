package auth

import "errors"

// Issuer abstracts token generation/validation so the transport layer
// doesn't care whether we use JWT, opaque tokens, etc.
type Issuer interface {
	Generate(username string) (string, error)
	Validate(token string) (string, error)
}

type DummyIssuer struct {
	token string
}

func NewDummyIssuer(token string) *DummyIssuer {
	return &DummyIssuer{token: token}
}

func (d *DummyIssuer) Generate(username string) (string, error) {
	if username == "" {
		return "", errors.New("username required")
	}
	return d.token, nil
}

func (d *DummyIssuer) Validate(token string) (string, error) {
	if token != d.token {
		return "", errors.New("invalid token")
	}
	// We don't encode any user data for the dummy implementation,
	// but we still return a static username to keep the surface consistent.
	return "admin", nil
}
