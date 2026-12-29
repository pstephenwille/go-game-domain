# A Game that can't be created within 20 hours is called off

Accepting a Challenge and creating its Game happen in two services without a shared transaction (ADR 0005), so a Challenge can be accepted while its Game can't be created. Both services keep trying for 20 hours, counted from when the Challenge was accepted, which is `startedAt` on the `GameStarted` event. From then on Gameplay never creates the Game, even if the event arrives late or again, and the accepted Challenge is a Failed Start. Nobody has to resend anything. The Game's page tells its two Players that it was called off, so a Game that appeared later would contradict what they were told.

The limit is 20 hours because Players sends the event from its database's stream of changes, which keeps each change for only 24. Stopping earlier leaves time to set the event aside before the stream deletes it.

Neither service tells the other about a Failed Start. Each works it out from `startedAt`. The site asks Players whether the Game can still be created and, once it can't, asks Gameplay whether it exists. Only if it doesn't is it a Failed Start.

## Considered Options

- **Set a failed start aside after a few minutes, for a person to resend**: rejected. Most failures end by themselves, and a start that waits for a person may wait forever.
- **Count each service's 20 hours from when it got the event**: rejected. The two could add up to 40 hours, and the site couldn't tell when to stop waiting.
- **Gameplay tells Players when it gives up**: rejected. Gameplay never hears of a start that Players couldn't send, and the message could fail like the event it is about.
- **Delete the accepted Challenge**: rejected. The site needs it to tell the two Players what happened.
- **Send the Players a Notification**: rejected. The Game's page is enough, and a Notification couldn't cover a start that Gameplay never heard of.

## Consequences

- After a long outage, a Game can appear up to 20 hours after its Challenge was accepted, when its Players may have started another.
- The limit is part of the contracts. Players and Gameplay each hold the number, so changing it means changing both.
- The accepted Challenge isn't marked as a Failed Start anywhere, so finding them all means comparing Players' accepted Challenges with Gameplay's Games.
