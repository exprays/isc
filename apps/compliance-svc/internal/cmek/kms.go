package cmek

import (
	"context"
	"encoding/base64"
	"fmt"

	kms "cloud.google.com/go/kms/apiv1"
	kmspb "cloud.google.com/go/kms/apiv1/kmspb"
)

type Client struct {
	kmsClient *kms.KeyManagementClient
	keyName   string // full KMS key resource name
}

func New(ctx context.Context, gcpProject, keyRingID, keyID, region string) (*Client, error) {
	c, err := kms.NewKeyManagementClient(ctx)
	if err != nil {
		return nil, fmt.Errorf("kms client: %w", err)
	}

	keyName := fmt.Sprintf(
		"projects/%s/locations/%s/keyRings/%s/cryptoKeys/%s",
		gcpProject, region, keyRingID, keyID,
	)

	return &Client{kmsClient: c, keyName: keyName}, nil
}

// Encrypt encrypts plaintext using the CMEK key.
func (c *Client) Encrypt(ctx context.Context, plaintext []byte) (string, error) {
	resp, err := c.kmsClient.Encrypt(ctx, &kmspb.EncryptRequest{
		Name:      c.keyName,
		Plaintext: plaintext,
	})
	if err != nil {
		return "", fmt.Errorf("kms encrypt: %w", err)
	}
	return base64.StdEncoding.EncodeToString(resp.Ciphertext), nil
}

// Decrypt decrypts a base64-encoded ciphertext using the CMEK key.
func (c *Client) Decrypt(ctx context.Context, ciphertextB64 string) ([]byte, error) {
	ct, err := base64.StdEncoding.DecodeString(ciphertextB64)
	if err != nil {
		return nil, fmt.Errorf("base64 decode: %w", err)
	}

	resp, err := c.kmsClient.Decrypt(ctx, &kmspb.DecryptRequest{
		Name:       c.keyName,
		Ciphertext: ct,
	})
	if err != nil {
		return nil, fmt.Errorf("kms decrypt: %w", err)
	}
	return resp.Plaintext, nil
}

// RotateKey creates a new key version (rotation).
func (c *Client) RotateKey(ctx context.Context) error {
	_, err := c.kmsClient.CreateCryptoKeyVersion(ctx, &kmspb.CreateCryptoKeyVersionRequest{
		Parent:           c.keyName,
		CryptoKeyVersion: &kmspb.CryptoKeyVersion{},
	})
	return err
}

func (c *Client) Close() {
	c.kmsClient.Close()
}
