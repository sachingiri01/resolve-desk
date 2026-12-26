# What I asked Code0

[Back to README](../README.md)

I used the Code0 extension in VS Code while building ResolveDesk. Here’s what I asked it to help me with.

## 1. Ticket list and board

I asked Code0 to check whether my MongoDB indexes matched how employees filter their own tickets and how admins filter the whole team’s queue.

## 2. User permissions

I asked if someone could register as an admin by adding a role to the request. I also asked whether a user could delete someone else’s ticket if they knew its ID, or delete their own ticket after an admin had been assigned.

## 3. Delete confirmation

I asked which parts of the delete dialog I could reuse on other pages and whether the backend would reject a delete request sent without confirmation.

## 4. Sign-in bug

The login request returned 200, but Edge still showed the sign-in form. I asked Code0 to check whether clearing the previous user’s cached data was also clearing the session.

## 5. Comments during ticket deletion

I asked what would happen if a user posted a comment just as an admin deleted the ticket. Could the comment stay in the database after the ticket was gone? I also asked how to test that case.
