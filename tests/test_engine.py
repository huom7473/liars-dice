import unittest
import json
from pathlib import Path
import numpy as np
import engine as e
from engine.export import data


class Rules(unittest.TestCase):
    def test_public_lookups(self):
        for i, bid in enumerate(e.BIDS):
            label = str(bid)
            self.assertEqual(e.bid_id(label), i)
            self.assertEqual(e.legal_raises(label), e.BIDS[i + 1:])
            if bid.face == 1:
                self.assertEqual(e.bid_id(label + "z"), i)
        for i, hand in enumerate(e.HANDS):
            self.assertEqual(e.hand_id(hand[::-1]), i)

    def test_every_pair_of_bids(self):
        self.assertEqual(len(set(e.BIDS)), 111)
        for i, (q, f, m) in enumerate(e.BIDS):
            self.assertTrue(q >= 3 or (q, f, m) == (2, 1, 'z'))
            for j, (n, g, k) in enumerate(e.BIDS):
                if m == k:
                    legal = n > q or (n == q and (g-2)%6 > (f-2)%6)
                else:
                    legal = n >= (q*2 if m == 'z' else q//2+1)
                self.assertEqual(i < j, legal)
        for label in ('2 2z', '2 6f', '3 1f', '13 1'):
            self.assertRaises(ValueError, e.bid_id, label)
        self.assertRaises(ValueError, e.hand_id, '13456')

    def test_all_showdowns(self):
        self.assertEqual(len(e.HANDS), 246)
        self.assertEqual(e.WEIGHTS.sum(), 7056)
        for b in e.BIDS:
            faces = str(b.face) + ('1' if b.mode == 'f' else '')
            c = np.array([sum(d in faces for d in h) for h in e.HANDS])
            c[c == 5] = 6
            np.testing.assert_array_equal(e.showdown(b), np.add.outer(c, c) >= b.quantity)
            hist = [1024,2320,2080,1280,320,0,32] if b.mode == 'f' else [3005,2525,1250,250,25,0,1]
            np.testing.assert_array_equal(np.bincount(c, weights=e.WEIGHTS), hist)
            tails = np.array([sum(hist[max(0,b.quantity-x):]) for x in c])
            np.testing.assert_array_equal(e.showdown(b) @ e.WEIGHTS, tails)

    def test_ranges(self):
        self.assertAlmostEqual(e.probability_true('43232','4 2f'), 3712/7056)
        w = e.posterior(e.support(e.Bid(4,6,'f')) >= 2)
        self.assertAlmostEqual(e.probability_true('22334','3 2z',w), 1760/3712)
        self.assertAlmostEqual(e.challenge_ev('11111','6 2f'), -1)
        self.assertRaises(ValueError, e.normalize, np.zeros(246))

    def test_export(self):
        self.assertEqual(json.loads(Path('frontend/model.json').read_text()), data())
