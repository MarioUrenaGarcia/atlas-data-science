---
id: potencia-estadistica
titulo: Potencia estadística
titulo_en: Statistical power
alias:
  - potencia de una prueba
  - 1 - beta
modulo: 6
submodulo: '6.4'
orden: 6
nivel: basico
prerrequisitos:
  - error-tipo-i-y-error-tipo-ii
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - potencia
  - tamaño de muestra
resumen: >
  Es la probabilidad de rechazar la hipótesis nula cuando es falsa, es decir, de detectar un efecto real.
  Aumenta con el tamaño del efecto, el tamaño de muestra y el nivel de significancia.
formula: '1 - \beta(\theta) = P_\theta(\text{rechazar } H_0),\quad \theta \in \Theta_1'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.4
    n: 30
    verdad: alternativa
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
publicado: true
---

## Intuición

Un telescopio con poca apertura no distingue una estrella tenue aunque esté ahí. La **potencia** es la capacidad de una prueba para "ver" un efecto real: la probabilidad de rechazar $H_0$ cuando la alternativa es cierta. Un estudio con potencia de 20 % fallará en detectar un efecto verdadero cuatro de cada cinco veces.

Tres cosas aumentan la potencia: un efecto más grande (más fácil de ver), más datos (menos ruido en el promedio) y un nivel de significancia más permisivo. También ayuda reducir la variabilidad con mejores mediciones o diseños pareados. Calcular la potencia antes de un estudio evita gastar recursos en experimentos que casi seguramente no concluirán nada.

## Definición

:::definicion[Potencia]
La **función de potencia** de una prueba con región de rechazo $R$ es $\pi(\theta) = P_\theta(\mathbf{X} \in R)$. Para $\theta \in \Theta_1$ es la probabilidad de decisión correcta, $1 - \beta(\theta)$; para $\theta \in \Theta_0$ es la probabilidad de error tipo I.
:::

Para la prueba $z$ bilateral con efecto $\delta = (\mu - \mu_0)/\sigma$:
$$
1 - \beta = 1 - \Phi\big(z_{1-\alpha/2} - \delta\sqrt{n}\big) + \Phi\big(-z_{1-\alpha/2} - \delta\sqrt{n}\big).
$$

:::nota[Qué significa cada símbolo]
- $\pi(\theta)$: función de potencia; $R$: región de rechazo; $\Theta_1$: valores bajo $H_1$.
- $1 - \beta$: potencia; $\delta$: efecto estandarizado; $\mu$, $\mu_0$: media real y bajo $H_0$; $\sigma$: desviación.
- $n$: tamaño de muestra; $\Phi$: normal estándar; $z_{1-\alpha/2}$: valor crítico.
:::

## Cómo usar la visualización

La zona verde bajo la curva naranja es la potencia: la parte de la distribución real del estadístico que cae en la región de rechazo. Los estudios simulados se generan con efecto 0.4 y $n = 30$; los verdes son detecciones correctas.

Experimentos sugeridos:

1. Mover el efecto: con 0.1 casi nada es verde; con 0.8 casi todo.
2. Subir $n$ con efecto fijo: la curva naranja se aleja de la azul y la potencia crece.
3. Cambiar a una cola en la dirección correcta: con el mismo $\alpha$, la potencia aumenta.

## Ejemplo

Probetas de concreto con resistencia nominal de 500 kg/cm² y $\sigma = 6$ kg/cm²; se quiere detectar una resistencia media real de 497 kg/cm² ($\delta = -0.5$).

1. Con $n = 25$: $\delta\sqrt{n} = -2.5$ y la potencia es $0.705$.
2. Con $n = 10$: $\delta\sqrt{n} = -1.58$ y la potencia baja a $0.35$.
3. Para 80 % de potencia: $n = \big((1.96 + 0.842)/0.5\big)^2 = 31.4$, es decir, 32 probetas.
4. Para detectar 499 kg/cm² ($\delta = -0.17$) con 80 % harían falta unas 283 probetas.

:::figura[Probetas con resistencia media real de 497 kg/cm² y 32 observaciones: la potencia alcanza el 80 %.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.5
n: 32
verdad: alternativa
```
:::

## Propiedades

- **Crece con $|\delta|$, con $n$ y con $\alpha$.**
- **Igual a α en la frontera** de la nula ($\delta = 0$).
- **Tiende a 1** cuando $n \to \infty$ para cualquier efecto distinto de cero en una prueba consistente.
- **Convención:** se suele planear con potencia de 80 % o 90 %.

:::figura[Efecto pequeño, 0.2, con 30 datos: la potencia ronda el 20 %.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.2
n: 30
verdad: alternativa
```
:::

## Errores comunes

- **Calcular la potencia "observada" con el efecto estimado después del estudio.** Es una función del valor p y no aporta información nueva.
- **Concluir que no hay efecto tras un estudio de baja potencia.** La ausencia de significancia era lo esperado aun con efecto real.
- **Planear con un efecto optimista.** Si el efecto real es menor, la potencia real será mucho menor que la planeada.

:::figura[Planear para un efecto de 0.8 con 13 datos da 80 % de potencia, pero si el efecto real es 0.4 la potencia cae a cerca de 30 %.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.4
n: 13
verdad: alternativa
```
:::

## Conexiones

La potencia es el complemento del [[error-tipo-i-y-error-tipo-ii|error tipo II]]. Su dependencia del efecto es la [[curva-de-potencia]] y su uso para planear estudios es el [[analisis-de-potencia-y-tamano-de-muestra]]. Depende del [[nivel-de-significancia]] y del [[tamano-del-efecto]].

## Formulario

:::formula[Función de potencia]
$$
\pi(\theta) = P_\theta(\mathbf{X} \in R)
$$

- $\pi(\theta)$: potencia; $\theta$: valor del parámetro; $P_\theta$: probabilidad cuando el parámetro vale $\theta$; $\mathbf{X}$: datos; $R$: región de rechazo.
:::

:::formula[Potencia de la prueba z bilateral]
$$
1 - \beta = 1 - \Phi\big(z_{1-\alpha/2} - \delta\sqrt{n}\big) + \Phi\big(-z_{1-\alpha/2} - \delta\sqrt{n}\big)
$$

- $1 - \beta$: potencia; $\delta$: efecto estandarizado; $n$: tamaño; $\Phi$: normal estándar; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha.
:::

:::formula[Tamaño de muestra aproximado]
$$
n = \Big(\frac{z_{1-\alpha/2} + z_{1-\beta}}{\delta}\Big)^2
$$

- $n$: tamaño; $\delta$: efecto estandarizado; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $z_{1-\beta}$: cuantil normal de la potencia deseada (0.842 para 80 %).
:::
