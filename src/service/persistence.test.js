const persistence = require('./persistence')

const SYSTEM_ACCOUNT_ID = 'SYS_ACC_ID';

describe('persistence', () => {
    let jiraGetCurrentUser;
    
    beforeEach(() => {
        jiraGetCurrentUser = jest.spyOn(persistence.jira, 'getCurrentUser');
        jiraGetCurrentUser.mockReturnValue(Promise.resolve({accountId: SYSTEM_ACCOUNT_ID}));
    });

    afterEach(() => {
        jiraGetCurrentUser.mockRestore();
    });

    describe('getSystemAccountId', () => {

        it('returns the system user account ID', async () => {
            let userId = await persistence.getSystemAccountId();
            expect(userId).toBe(SYSTEM_ACCOUNT_ID);
        });
    })

    describe('convertEmail', () => {

        it('returns system email if no given email', async () => {
            const getSystemAccountId = jest.spyOn(persistence, 'getSystemAccountId');
            getSystemAccountId.mockReturnValue(Promise.resolve());

            let userId = await persistence.convertEmail(null);
            expect(userId).toBe(SYSTEM_ACCOUNT_ID);

            userId = await persistence.convertEmail(undefined);
            expect(userId).toBe(SYSTEM_ACCOUNT_ID);

            getSystemAccountId.mockRestore();
        });

        it('searches for users and gets the account ID', async () => {
            const searchUsers = jest.spyOn(persistence.jira, 'searchUsers');
            searchUsers.mockReturnValue(Promise.resolve([{accountId: SYSTEM_ACCOUNT_ID}]));

            const userId = await persistence.convertEmail('bobs.uncle@hmcts.net');

            expect(userId).toBe(SYSTEM_ACCOUNT_ID);

            searchUsers.mockRestore();
        })

        describe('lookup failures', () => {
            const email = 'reporter@example.test';
            let searchUsers;
            let log;

            beforeEach(() => {
                searchUsers = jest.spyOn(persistence.jira, 'searchUsers');
                log = jest.spyOn(console, 'log').mockImplementation(() => {});
            });

            afterEach(() => {
                searchUsers.mockRestore();
                log.mockRestore();
            });

            it('returns undefined and logs a fixed message when Jira finds no user', async () => {
                searchUsers.mockResolvedValue([]);

                await expect(persistence.convertEmail(email)).resolves.toBeUndefined();

                expect(log.mock.calls).toEqual([['Failed to find user in Jira by email']]);
            });

            it('falls back to the system account and omits Jira request details from logs', async () => {
                const uri = `https://jira.example.test/rest/api/2/user/search?query=${encodeURIComponent(email)}`;
                searchUsers.mockRejectedValue(new Error(JSON.stringify({ uri })));

                await expect(persistence.convertEmail(email)).resolves.toBe(SYSTEM_ACCOUNT_ID);

                expect(log.mock.calls).toEqual([['Jira user lookup failed']]);
            });
        });
    })

    describe('extractJiraId', () => {
        it('extracts the key', () => {
            const actual = persistence.extractJiraIdFromBlocks([
                {},
                {},
                {},
                {},
                {
                    elements: [
                        {
                            text: 'View on Jira: <https://tools.hmcts.net/jira/browse/POFCC-61?someArg=3>'
                        }
                    ]
                }
            ])

            expect(actual).toBe('POFCC-61')
        })
    })
});


