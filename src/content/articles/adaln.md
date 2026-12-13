---
{ title: 特征融合之 Adaptive Layer Normalization (adaLN), summary: DiT里的核心改动之一，当前世界模型条件调制的范式基础, kind: technical-note, featured: true, draft: false, date: 2026-10-09T14:19, category: 算法笔记, series: DL&Math, cover: https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/imagebed/covers/2026/20261009-163733-341.png, tags: [ Attention, Deep Learning, Math, Transformer ] }
---

关于 DiT，想必已经是生成式领域耳熟能详的一个工作了，这里推荐看知乎大佬科技猛兽的博客[扩散模型解读](<https://zhuanlan.zhihu.com/p/687092760>)，不过今天我们要聊的不是 DiT 本身，而是其中一个很重要的信息融合方法—— AdaLN。

> 最早知道AdaLN其实不是在扩散模型中，而是在自动驾驶领域，其实有点反直觉，因为主包本身不是做生成式的，后来意识到很多算法的共同性，也意识到最近生成式领域算法的发展极大程度促进了世界模型、具身、自动驾驶算法的突破。因此，打破壁垒丰富自己的武器库还是很有必要的！

话不多说我们直接进入正文，DiT的论文在这里[Scalable Diffusion Models with Transformers](<https://arxiv.org/pdf/2212.09748>)，有兴趣的可以读读。

# 信息融合的方法
DiT（Diffusion transformer）正如其名，沿用了Transformer的一般结构，即 `input -> layer_norm -> multi-head-att -> layer_norm -> feedforward` 结构，但是由于 DiT 是用于扩散模型，所以会涉及到 timestep 和 label 等 condition 的输入，所以这块需要考虑如何把这两个信息进行融合到 transformer 里面来。

常见的信息融合方法大概有下面几种：
* **add**：`f = x + y`, 类似残差连接的形式，直接作用在同维度的 feature 上，但是一般 add 之后会接归一化层确保数值稳定

  PS. 门控理论上也算是 add 的一种吧, `f = gate * x + (1 - gate) * y`
* **concat** : `torch.cat([x, y], dim=1)` 通过扩展 feature 维度进行融合，理论上会再接降维操作，因此 concat + conv（mlp）和门控差不多。
* **attention**：通常是 cross-attn，将信息一方作为 Query，另一方作为 Key 计算注意力，最经典的就是 SuperGlue 的双向交叉注意力。
* <mark style="--mark-light:#f2d5b4;--mark-dark:#67482f;--mark-ink-light:#000000;--mark-ink-dark:#ffffff"> 以及还有今天要说的重点，条件归一化！</mark>

# 痛点与破局：为什么偏偏是 AdaLN？

在讨论具体方法之前，我们需要先厘清一个核心问题：**我们要融合的信息到底是什么类型的？** 不同的融合方法，本质上是为了解决不同维度的信息交互问题。我也看了很多博客，很多博主的表述脱离任务场景去谈优劣，是不严谨的。我们可以将信息融合大致分为两类场景：

*   **场景一：细粒度空间交互与多模态对齐（Cross-Attention / Concat 的主场）**
    *   **典型任务**：图像匹配（如 SuperGlue）、RGB 与光谱/点云融合。
    *   **分析**：在这些任务中，条件信息和主干信息之间存在复杂的**空间对应关系**或**多对多的语义交互**。比如图像匹配，网络必须知道“图 A 的角点对应图 B 的哪个位置”。
    *   **为什么不用 AdaLN？** 在这种场景下，显然不能用 AdaLN。因为 AdaLN 是一种**全局的通道级调制**（每个通道共享一个缩放和偏移），它完全没有“空间感知能力”，无法处理像素级或区域级的对应关系。这时候，Cross-Attention（计算空间注意力）或空间级的 Concat 才是正解。

*   **场景二：全局状态注入与分布调制（AdaLN / FiLM 的主场）**
    *   **典型任务**：扩散模型的去噪时间步 $t$、类别标签、自动驾驶中的自车速度与方向盘转角、具身智能的机器人本体感觉（Proprioception）。
    *   **分析**：这类条件信息通常是**低维的全局向量或标量**。它们不需要告诉网络“图像的哪个局部该变”，而是需要**从宏观上改变整个网络的行为模式或特征分布**。
    *   **痛点显现**：在这种“全局状态注入”的场景下，传统方法的劣势就暴露出来了：
        *   **注意力退化与冗余开销**：如果用 **Cross-Attention** 去融合低维标量（如时间步 $t$，序列长度 $M=1$），虽然计算复杂度是 $O(N \cdot M) = O(N)$ 而非 $O(N^2)$，但当 $M=1$ 时，Softmax 作用在单个值上结果恒为 $1$，注意力机制会直接**退化**为无意义的常数加权；同时还会引入额外的 QKV 投影计算开销（DiT 论文测算会增加约 15% 的 GFLOPs），属于典型的杀鸡用牛刀且效果欠佳。
        *   **信号稀释**：如果用简单的 **Add / Concat**，随着 Transformer 层数的加深（几十层甚至上百层），这些单薄的标量信号极易被深层网络**稀释**，导致模型深处“忘记”当前的条件。

{{< notice note >}}

在 DiT 和各类生成式世界模型中，Timestep 和全局控制指令恰恰属于**第二种（全局状态条件）**。我们需要一种**计算成本极低（$O(N)$）**、不需要空间对齐，但又能**在每一层深度调制全局特征分布**的方法。

{{< /notice >}}

# AdaLN 的数学原理
要理解 AdaLN，得先看它的老前辈 Layer Normalization (LN)。
### 标准 LayerNorm 的局限

在标准的 Transformer 中，LN 的基本操作是对**单个样本、单个 Token 内部的所有特征通道（Hidden 维度）** 进行归一化。假设输入特征为 $x$，其通道维度的均值为 $\mu$，方差为 $\sigma^2$，防除零极小项为 $\epsilon$，则归一化后的特征 $\hat{x}$ 可以表示为：

$$
\hat{x} = \frac{x - \mu}{\sqrt{\sigma^2 + \epsilon}}
$$

为了恢复模型的表达能力（避免归一化破坏了网络学到的特征分布），通常会加入**可训练的全局参数**：缩放参数 $\gamma$ 和偏移参数 $\beta$。所以标准 LN 的最终输出变为：

$$
y = \gamma \hat{x} + \beta = \gamma \frac{x - \mu}{\sigma} + \beta
$$

**局限在哪里？**
注意公式里的 $\gamma$ 和 $\beta$。在标准 LN 中，它们是**全局静态**的可学习权重。这意味着，无论输入的是什么图像、处于去噪的哪个阶段（时间步 $t$），这一层的归一化行为都是“死板”的、一成不变的。它无法根据外部条件“看人下菜碟”。

### 数学本质：AdaLN 如何“变魔术”？
<mark style="--mark-light:#cce5e5;--mark-dark:#2f5153;--mark-ink-light:#000000;--mark-ink-dark:#ffffff">AdaLN (Adaptive Layer Normalization) 的核心思想极其优雅：**把静态的 $\gamma$ 和 $\beta$，变成由条件动态生成的参数。**
</mark>

假设我们有一个外部条件或上下文信息 $c$（在 DiT 官方实现中，是将时间步 $t$ 和类别 label 的 Embedding 映射到同维度后**逐元素相加** `c = t_emb + y_emb`；而在自动驾驶、具身智能等多条件任务中，则常采用拼接后过 MLP 的方式），AdaLN 会关闭底层 LN 自带的静态参数（`elementwise_affine=False`），将缩放参数和偏移参数改为由 $c$ 动态生成的 $\gamma_c$ 和 $\beta_c$：


$$
y = \gamma_c \frac{x - \mu}{\sigma} + \beta_c 
$$



这里的 $\gamma_c$ 和 $\beta_c$ 可以通过一个小型的神经网络（通常是简单的多层感知机 MLP）根据上下文信息 $c$ 实时计算得到的：


$$
\gamma_c = f_\gamma(c), \quad \beta_c = f_\beta(c)
$$



### **🔥 划重点：这背后的数学本质是什么？**
不要把 AdaLN 仅仅看作是“改了个参数”。从线性代数的角度看，$\gamma_c$ 控制了特征分布的**方差（尺度 Scale）**，$\beta_c$ 控制了特征分布的**均值（中心点 Shift）**。
这本质上是在潜空间中对特征图进行了一次**条件仿射变换 (Conditional Affine Transformation)**！
它没有增加任何额外的空间维度，也没有进行复杂的注意力计算，却直接“捏扁搓圆”了特征的分布。这种极深的控制力，是简单的 Add 或 Concat 根本无法比拟的。


# DiT 的神来之笔：AdaLN-Zero 与零初始化
如果你只了解到上面这一步，那你还只停留在基础版 AdaLN。DiT 论文之所以能一统江湖，是因为它打了一个极其关键的补丁：**AdaLN-Zero**。

**痛点**：研究者发现，在极深的 Transformer 中直接使用 AdaLN，由于随机初始化的 $\gamma$ 和 $\beta$ 会剧烈扰动初始特征分布，很容易引发**梯度爆炸或训练崩溃**。

**破局 (Zero-Initialization + 残差门控)**：
DiT 在每一个 Transformer Block 中，让 MLP 为 Attention 和 FFN 两个子层各生成 3 组参数：偏移 $\beta$、缩放 $\gamma$ 和**残差门控 $\alpha$**（每个 Block 共 6 组参数），并将 **MLP 最后一层的权重和偏置全部初始化为 0**。

注意这里有两个极其精妙的工程细节：
1. **缩放项写成 $(1 + \gamma)$，而不是直接乘 $\gamma$**；
2. **门控 $\alpha$ 乘在子层（MSA / FFN）输出之后，而不是直接乘在 AdaLN 后面**。

以 Attention 子层为例，完整的计算流为：

$$
h = (1 + \gamma_1) \odot \text{LN}(x) + \beta_1
$$

$$
x_{out} = x + \alpha_1 \odot \text{MSA}(h)
$$

**为什么这样设计？**
- **前向传播（完美恒等映射）**：训练第一步时，$\gamma_1 = 0, \beta_1 = 0, \alpha_1 = 0$。此时 $h = (1 + 0) \odot \text{LN}(x) + 0 = \text{LN}(x)$，子层正常前向计算，但最终残差相加时 $x_{out} = x + 0 \odot \text{MSA}(h) = x$。整个 Block 退化为完美的**恒等映射 (Identity Mapping)**，不会破坏输入信号。
- **反向传播（避免零梯度卡死）**：如果误把缩放写成 $\gamma \cdot \hat{x}$，初始时 $h=0$，会导致门控 $\alpha$ 的梯度也为 0，参数陷入鞍点无法更新。而写成 $(1+\gamma)$ 后，$\text{MSA}(h)$ 的输出非零，反向传播时 $\frac{\partial \mathcal{L}}{\partial \alpha_1} = \frac{\partial \mathcal{L}}{\partial x_{out}} \odot \text{MSA}(h) \neq 0$，参数能在第一步就拿到有效梯度并平稳“苏醒”。这个看似简单的 Trick，直接保证了数十亿参数的 DiT 模型能够极其稳定地收敛！


# 代码落地：极简 PyTorch 实现 DiT Block

看懂公式不如看懂核心代码。在 DiT 中，一个 Block 包含 MSA 和 FFN 两个子层，因此 `adaLN_modulation` 会一次性预测 **6 组参数**：$(\beta_1, \gamma_1, \alpha_1, \beta_2, \gamma_2, \alpha_2)$。

```python
import torch
import torch.nn as nn

def modulate(x, shift, scale):
    # 核心细节：(1 + scale) 确保初始化为 0 时退化为标准 LN 输出
    # x: [B, N, D], shift/scale: [B, D] -> unsqueeze(1) 广播到所有 token
    return x * (1 + scale.unsqueeze(1)) + shift.unsqueeze(1)

class DiTBlock(nn.Module):
    def __init__(self, hidden_size, num_heads):
        super().__init__()
        # 必须关闭 LN 自带的静态 affine 参数
        self.norm1 = nn.LayerNorm(hidden_size, elementwise_affine=False, eps=1e-6)
        self.attn = nn.MultiheadAttention(hidden_size, num_heads, batch_first=True)
        self.norm2 = nn.LayerNorm(hidden_size, elementwise_affine=False, eps=1e-6)
        self.mlp = nn.Sequential(
            nn.Linear(hidden_size, hidden_size * 4),
            nn.GELU(),
            nn.Linear(hidden_size * 4, hidden_size)
        )
        # 一次性生成 6 组调制参数：shift_msa, scale_msa, gate_msa, shift_mlp, scale_mlp, gate_mlp
        self.adaLN_modulation = nn.Sequential(
            nn.SiLU(),
            nn.Linear(hidden_size, 6 * hidden_size, bias=True)
        )
        # AdaLN-Zero 核心：最后一层权重和偏置全部零初始化
        nn.init.constant_(self.adaLN_modulation[-1].weight, 0)
        nn.init.constant_(self.adaLN_modulation[-1].bias, 0)

    def forward(self, x, c):
        # c 为全局条件向量 [B, D]
        shift_msa, scale_msa, gate_msa, shift_mlp, scale_mlp, gate_mlp = \
            self.adaLN_modulation(c).chunk(6, dim=1)
        
        # 1. Attention 子层 + 门控残差
        h = modulate(self.norm1(x), shift_msa, scale_msa)
        attn_out, _ = self.attn(h, h, h)
        x = x + gate_msa.unsqueeze(1) * attn_out
        
        # 2. FFN 子层 + 门控残差
        h = modulate(self.norm2(x), shift_mlp, scale_mlp)
        x = x + gate_mlp.unsqueeze(1) * self.mlp(h)
        return x
```
