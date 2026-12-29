import sys; W='/home/user/SpinalTap/.claude/worktrees/mori-atlas'; G=W+'/tools/blender/garments'; C=W+'/tools/blender/characters'
sys.path[:0]=[G+'/test',G,C,C+'/test']
import unittest, test_garments as t
def su(cls):
    cls.cut={'mori':'/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/g/cut.vrm'}; cls.whole={'mori':'/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/g/cale.vrm','kaito':'/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/g/kaito.vrm'}
import os
if not os.path.exists('/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/g/kaito.vrm'): t.run(t.order('kaito','/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/g/kaito.vrm','--bez-wyciec'))
t.Built.setUpClass=classmethod(su)
s=unittest.TestSuite(t.Sewn(n) for n in ('test_weights_sum_to_one_and_normals_are_a_metre_long','test_the_measures_tell_a_wrong_order_from_a_right_one'))
unittest.TextTestRunner().run(s)
