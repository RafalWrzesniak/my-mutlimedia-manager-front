// Replaces AWS Cognito in the browser. amazon-cognito-identity-js signs in with SRP in two calls:
// InitiateAuth returns a PASSWORD_VERIFIER challenge, RespondToAuthChallenge returns the tokens.
// The client does not verify the server's side of SRP, so any well-formed challenge works.
// No request ever reaches a real user pool, and no real password is needed.

export const TEST_USER = { sub: 'e2e-user', preferredUsername: 'Ala', email: 'ala@example.test' };

const base64Url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export function fakeIdToken(claims = {}) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: TEST_USER.sub,
    email: TEST_USER.email,
    preferred_username: TEST_USER.preferredUsername,
    token_use: 'id',
    iat: now,
    exp: now + 3600,
    ...claims,
  };
  return `${base64Url({ alg: 'none', typ: 'JWT' })}.${base64Url(payload)}.e2e`;
}

export async function fakeCognito(page) {
  await page.route(/^https:\/\/cognito-idp\.[\w-]+\.amazonaws\.com\//, async (route) => {
    const target = route.request().headers()['x-amz-target'] || '';
    const body = route.request().postDataJSON() || {};

    if (target.endsWith('.InitiateAuth')) {
      const username = body.AuthParameters?.USERNAME;
      return route.fulfill({
        contentType: 'application/x-amz-json-1.1',
        json: {
          ChallengeName: 'PASSWORD_VERIFIER',
          ChallengeParameters: {
            SALT: 'abcdef0123456789',
            SECRET_BLOCK: Buffer.from('e2e-secret-block').toString('base64'),
            SRP_B: 'ab'.repeat(128),
            USERNAME: username,
            USER_ID_FOR_SRP: username,
          },
        },
      });
    }

    if (target.endsWith('.RespondToAuthChallenge')) {
      const idToken = fakeIdToken();
      return route.fulfill({
        contentType: 'application/x-amz-json-1.1',
        json: {
          AuthenticationResult: {
            IdToken: idToken,
            AccessToken: idToken,
            RefreshToken: 'e2e-refresh-token',
            ExpiresIn: 3600,
            TokenType: 'Bearer',
          },
          ChallengeParameters: {},
        },
      });
    }

    return route.fulfill({
      status: 400,
      contentType: 'application/x-amz-json-1.1',
      json: { __type: 'NotSupported', message: `E2E fake Cognito does not handle ${target}` },
    });
  });
}
