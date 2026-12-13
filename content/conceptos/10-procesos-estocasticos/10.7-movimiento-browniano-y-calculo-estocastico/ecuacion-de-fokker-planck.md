---
id: ecuacion-de-fokker-planck
titulo: Ecuación de Fokker-Planck
titulo_en: Fokker-Planck equation
alias:
  - ecuación de Kolmogorov hacia adelante
  - ecuación de Smoluchowski
modulo: 10
submodulo: '10.7'
orden: 16
nivel: avanzado
prerrequisitos:
  - ecuaciones-diferenciales-estocasticas
  - derivadas-parciales
etiquetas:
  - ecuaciones en derivadas parciales
  - densidades
  - difusiones
  - distribución estacionaria
resumen: >
  Ecuación en derivadas parciales que describe cómo evoluciona la densidad de la solución de una ecuación
  diferencial estocástica: la deriva la transporta y la difusión la ensancha.
formula: '\frac{\partial p}{\partial t} = -\frac{\partial}{\partial x}\big(a(x)\, p\big) + \frac{1}{2}\frac{\partial^2}{\partial x^2}\big(b(x)^2\, p\big)'
visualizacion:
  componente: SDELab
  parametros:
    modo: fokker-planck
    modelo: doble-pozo
    inicial: 0
    sigma: 0.6
    horizonte: 4
    trayectorias: 2000
referencias:
  - clave: karlin-taylor
  - clave: oksendal
publicado: true
---

## Intuición

Una gota de tinta se suelta en un río. Cada partícula de tinta sigue una trayectoria aleatoria, pero la mancha completa evoluciona de manera ordenada: la corriente la arrastra y la agitación la ensancha. La concentración de tinta en cada punto cumple una ecuación determinista, aunque cada partícula sea impredecible.

La ecuación de Fokker-Planck es esa descripción para una ecuación diferencial estocástica. La densidad $p(t, x)$ de la solución cambia por dos razones. El término de deriva mueve la probabilidad en la dirección de $a(x)$, como la corriente. El término de difusión la reparte desde las zonas de alta concentración hacia las de baja, con intensidad $b(x)^2/2$, como la agitación.

Cuando la deriva empuja hacia ciertas regiones y la difusión dispersa, ambos efectos pueden equilibrarse y la densidad deja de cambiar: esa es la densidad estacionaria. En el doble pozo, la densidad estacionaria tiene dos jorobas, una en cada pozo.

## Definición

:::definicion[Ecuación de Fokker-Planck]
Si $X_t$ resuelve $dX_t = a(X_t)\, dt + b(X_t)\, dW_t$ y tiene densidad $p(t, x)$, entonces
$$
\frac{\partial p}{\partial t}(t, x) = -\frac{\partial}{\partial x}\big(a(x)\, p(t, x)\big) + \frac{1}{2}\frac{\partial^2}{\partial x^2}\big(b(x)^2\, p(t, x)\big),
$$
con $p(0, \cdot)$ igual a la densidad de $X_0$.
:::

Se escribe también como una ley de conservación, $\partial_t p = -\partial_x J$, con flujo de probabilidad $J = a\,p - \tfrac{1}{2}\partial_x(b^2 p)$. Con difusión constante $b$ y deriva $a = U'$, la densidad estacionaria, que anula el flujo, es
$$
p_\infty(x) \propto \exp\!\Big(\frac{2\,U(x)}{b^2}\Big).
$$

:::nota[Qué significa cada símbolo]
- $p(t, x)$: densidad de $X_t$ en el punto $x$.
- $a(x)$: deriva; $b(x)$: difusión de la ecuación diferencial estocástica.
- $\partial_t$, $\partial_x$, $\partial^2_x$: derivadas parciales respecto al tiempo y al espacio.
- $J$: flujo de probabilidad.
- $U$: potencial con $U' = a$.
- $p_\infty$: densidad estacionaria.
:::

## Cómo usar la visualización

Se resuelve la ecuación de Fokker-Planck en una rejilla, con un esquema que conserva la probabilidad, y por separado se simulan muchas partículas con Euler-Maruyama. La curva azul es la densidad de la ecuación, el histograma es el de las partículas y la línea discontinua es la densidad estacionaria. El panel compara la media y la probabilidad de estar a la derecha de cero calculadas de las dos maneras, y da la distancia a la estacionaria.

Se controlan el modelo (Ornstein-Uhlenbeck o doble pozo), el valor inicial y la intensidad del ruido.

Experimentos sugeridos:

- En el doble pozo desde 0, observa que la densidad se parte en dos jorobas simétricas y el histograma la sigue.
- Empieza en 1 y verifica que la masa a la derecha de cero baja lentamente hacia 0.5 conforme las partículas cruzan.
- Cambia a Ornstein-Uhlenbeck y observa que la densidad sigue siendo una sola campana que se mueve y se ensancha.

## Ejemplo

Para el movimiento browniano con deriva, $dX = \mu\, dt + \sigma\, dW$ con $X_0 = 0$:

1. La ecuación es $\partial_t p = -\mu\, \partial_x p + \tfrac{\sigma^2}{2}\partial_x^2 p$.
2. Se propone $p(t, x) = \frac{1}{\sqrt{2\pi\sigma^2 t}} \exp\!\big(-\frac{(x - \mu t)^2}{2\sigma^2 t}\big)$, la densidad $\mathcal{N}(\mu t, \sigma^2 t)$.
3. Con $z = x - \mu t$, se verifica que $\partial_t p = p\big(-\tfrac{1}{2t} + \tfrac{\mu z}{\sigma^2 t} + \tfrac{z^2}{2\sigma^2 t^2}\big)$ y que el lado derecho da lo mismo.
4. Para Ornstein-Uhlenbeck con $a(x) = -\theta x$ y $b = \sigma$: $U(x) = -\theta x^2/2$ y $p_\infty \propto e^{-\theta x^2/\sigma^2}$, una normal con varianza $\sigma^2/(2\theta)$.
5. Para el doble pozo con $a(x) = x - x^3$ y $\sigma = 0.6$: $U(x) = x^2/2 - x^4/4$ y $p_\infty \propto \exp\big((x^2 - x^4/2)/0.36\big)$, con máximos en $x = \pm 1$.

:::figura[El ejemplo de Ornstein-Uhlenbeck desde 1.5: la densidad de la ecuación y el histograma de partículas se desplazan juntos hacia 0 y se estabilizan en la normal estacionaria.]{componente="SDELab"}
```yaml
modo: fokker-planck
modelo: ornstein-uhlenbeck
inicial: 1.5
sigma: 0.6
horizonte: 3
trayectorias: 2000
```
:::

## Propiedades

- **Conservación de la probabilidad.** $\int p(t, x)\, dx = 1$ para todo $t$, porque la ecuación es una ley de conservación.
- **Dualidad con la ecuación hacia atrás.** La ecuación de Kolmogorov hacia atrás, $\partial_t u = a\,\partial_x u + \tfrac{1}{2} b^2 \partial_x^2 u$, gobierna $u(t, x) = \mathbb{E}[f(X_t) \mid X_0 = x]$.
- **Densidad estacionaria explícita.** En una dimensión con flujo nulo, $p_\infty \propto b^{-2} \exp\big(\int 2a/b^2\big)$.
- **Tiempo de relajación.** En el doble pozo con poco ruido, el paso entre pozos es raro y la densidad tarda un tiempo exponencialmente largo en equilibrar las dos jorobas.

:::figura[Propiedad del tiempo de relajación: en el doble pozo desde 1 con ruido 0.5, casi toda la masa sigue a la derecha de cero al final del horizonte, lejos del equilibrio de 0.5.]{componente="SDELab"}
```yaml
modo: fokker-planck
modelo: doble-pozo
inicial: 1
sigma: 0.5
horizonte: 6
trayectorias: 2000
```
:::

## Errores comunes

- **Poner la difusión fuera de la segunda derivada.** El término es $\tfrac{1}{2}\partial_x^2(b^2 p)$, no $\tfrac{1}{2} b^2 \partial_x^2 p$, cuando $b$ depende de $x$.
- **Confundir la densidad con una trayectoria.** La ecuación describe la distribución del conjunto, no el camino de una partícula.
- **Esperar que la densidad estacionaria se alcance pronto.** Con pozos profundos o poco ruido, el equilibrio entre regiones puede tardar mucho más que el horizonte observado.

:::figura[Error común: confundir densidad con trayectoria. Con ruido alto en el doble pozo, cada partícula salta entre pozos todo el tiempo, pero la densidad del conjunto ya está quieta.]{componente="SDELab"}
```yaml
modo: fokker-planck
modelo: doble-pozo
inicial: 0
sigma: 1.2
horizonte: 4
trayectorias: 2000
```
:::

## Conexiones

Describe la densidad de las [[ecuaciones-diferenciales-estocasticas]] con [[derivadas-parciales]] y es la versión continua de las [[ecuaciones-de-kolmogorov-hacia-adelante-y-hacia-atras|ecuaciones de Kolmogorov hacia adelante]]. Su estado estacionario generaliza la [[distribucion-estacionaria]] de una cadena de Markov. Para el [[proceso-de-ornstein-uhlenbeck]] da una normal y para el [[proceso-de-cox-ingersoll-ross]] una gamma.

## Formulario

:::formula[Ecuación de Fokker-Planck]
$$
\frac{\partial p}{\partial t} = -\frac{\partial}{\partial x}\big(a(x)\, p\big) + \frac{1}{2}\frac{\partial^2}{\partial x^2}\big(b(x)^2\, p\big)
$$

- $p(t, x)$: densidad.
- $a$: deriva; $b$: difusión.
:::

:::formula[Flujo de probabilidad]
$$
J(t, x) = a(x)\, p - \frac{1}{2}\frac{\partial}{\partial x}\big(b(x)^2\, p\big), \qquad \frac{\partial p}{\partial t} = -\frac{\partial J}{\partial x}
$$

- $J$: probabilidad que cruza el punto $x$ por unidad de tiempo.
:::

:::formula[Densidad estacionaria con difusión constante]
$$
p_\infty(x) \propto \exp\!\Big(\frac{2\,U(x)}{b^2}\Big), \qquad U'(x) = a(x)
$$

- $U$: potencial de la deriva; $b$: difusión constante.
:::

:::formula[Ecuación hacia atrás]
$$
\frac{\partial u}{\partial t} = a(x)\frac{\partial u}{\partial x} + \frac{1}{2} b(x)^2 \frac{\partial^2 u}{\partial x^2}, \qquad u(t, x) = \mathbb{E}[f(X_t) \mid X_0 = x]
$$

- $u$: valor esperado de una función $f$ del estado futuro, como función del estado inicial $x$.
:::
