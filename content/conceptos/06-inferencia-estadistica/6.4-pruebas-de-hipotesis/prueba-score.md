---
id: prueba-score
titulo: Prueba score (multiplicador de Lagrange)
titulo_en: Score test (Lagrange multiplier test)
alias:
  - prueba de Rao
  - prueba del multiplicador de Lagrange
  - prueba LM
modulo: 6
submodulo: '6.4'
orden: 17
nivel: avanzado
prerrequisitos:
  - prueba-de-wald
etiquetas:
  - inferencia
  - pruebas asintóticas
  - score
  - verosimilitud
resumen: >
  Evalúa la pendiente de la log-verosimilitud en el valor de la hipótesis nula, escalada por la información en
  ese mismo valor. Solo requiere ajustar el modelo restringido, por lo que es cómoda para probar extensiones.
formula: 'S = \frac{U(\theta_0)^2}{n\,I(\theta_0)} \;\dot\sim\; \chi^2_1\quad \text{bajo}\ H_0'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: trinidad
    n: 50
    exitos: 20
referencias:
  - clave: casella-berger
    capitulo: '10'
  - clave: agresti
publicado: true
---

## Intuición

Si la hipótesis nula fuera cierta, el valor $\theta_0$ estaría cerca de la cima de la log-verosimilitud y la pendiente ahí sería pequeña. La **prueba score** mide justamente esa pendiente en $\theta_0$: una pendiente pronunciada indica que moviéndose desde $\theta_0$ el ajuste mejora mucho, así que los datos señalan en otra dirección.

Para juzgar si la pendiente es grande se divide entre su variabilidad, que es la información de Fisher en $\theta_0$. Todo se evalúa bajo la nula: no hace falta ajustar el modelo completo. Por eso se usa para probar si conviene agregar un término a un modelo ya ajustado. Para una proporción, invertirla da el intervalo de Wilson.

## Definición

:::definicion[Prueba score]
Con score $U(\theta) = \ell'(\theta)$ e información de Fisher por observación $I(\theta)$,
$$
S = \frac{U(\theta_0)^2}{n\,I(\theta_0)}\quad \text{o}\quad Z_S = \frac{U(\theta_0)}{\sqrt{n\,I(\theta_0)}}.
$$
Bajo $H_0: \theta = \theta_0$, $S \;\dot\sim\; \chi^2_1$. Con varios parámetros, $S = \mathbf{U}^\top \mathbf{I}_n^{-1}\mathbf{U}$ evaluado en el estimador restringido, con límite $\chi^2_r$.
:::

Para una proporción, $U(p_0) = n(\hat{p} - p_0)/(p_0(1 - p_0))$ e $I(p_0) = 1/(p_0(1 - p_0))$, de donde $S = (\hat{p} - p_0)^2/(p_0(1 - p_0)/n)$: el estadístico usual de la prueba de proporciones.

:::nota[Qué significa cada símbolo]
- $U(\theta)$: función score; $\ell'$: derivada de la log-verosimilitud.
- $I(\theta)$: información de Fisher de una observación; $n$: tamaño; $\theta_0$: valor bajo $H_0$.
- $S$: estadístico score; $Z_S$: su versión con signo; $r$: restricciones.
- $\hat{p}$: proporción muestral; $p_0$: proporción bajo $H_0$.
:::

## Cómo usar la visualización

Proporción con 20 éxitos en 50 ensayos. La línea verde es la tangente a la log-verosimilitud en $p_0$; su pendiente, escalada por la información en $p_0$, es la prueba score. Las lecturas comparan las tres pruebas en cada $p_0$.

Experimentos sugeridos:

1. Cerca de $\hat{p} = 0.4$ la tangente es casi horizontal y los tres estadísticos son pequeños.
2. Al alejarse $p_0$, la tangente se inclina y la score crece.
3. Bajar a 3 éxitos: con la curva asimétrica, la score y Wald se separan.

## Ejemplo

Un jugador encesta 6 de 20 tiros libres; $H_0: p = 0.5$.

1. Score: $U(0.5) = 20(0.3 - 0.5)/0.25 = -16$.
2. Información: $n\,I(0.5) = 20/0.25 = 80$.
3. $S = 256/80 = 3.20$; $p = 0.074$.
4. Coincide con la prueba z de proporciones: $z = -0.2/\sqrt{0.25/20} = -1.79$, $z^2 = 3.20$.

:::figura[Siete éxitos en 25, una proporción parecida a la del ejemplo: la tangente en p = 0.5 tiene una pendiente pronunciada.]{componente="HypothesisTestViz"}
```yaml
modo: trinidad
n: 25
exitos: 7
```
:::

## Propiedades

- **Solo requiere el modelo bajo $H_0$.**
- **Invariante a reparametrizaciones** cuando se usa la información esperada.
- **Asintóticamente equivalente** a Wald y a la razón de verosimilitudes.
- **Intervalos score:** invertida da intervalos con buena cobertura, como el de Wilson.

:::figura[Intervalo de Wilson, la inversión de la prueba score, con 20 ensayos y p = 0.05: cobertura de 93 %, muy superior a la cobertura exacta de cerca del 64 % del intervalo de Wald en el mismo caso.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: wilson
n: 20
p: 0.05
```
:::

## Errores comunes

- **Evaluar la información en el estimador en lugar de en $\theta_0$.** Eso la convierte en otra prueba.
- **Creer que es menos rigurosa por no ajustar el modelo completo.** Tiene la misma justificación asintótica.
- **Usarla con muy pocos datos sin revisar.** Como las demás, es una aproximación.

:::figura[Cuatro éxitos en 30: con la curva asimétrica, score y Wald difieren notablemente.]{componente="HypothesisTestViz"}
```yaml
modo: trinidad
n: 30
exitos: 4
```
:::

## Conexiones

Se basa en la [[funcion-score]] y la [[informacion-de-fisher]]. Completa la trinidad con la [[prueba-de-wald]] y la [[prueba-de-razon-de-verosimilitud]]. Para proporciones coincide con la [[prueba-de-proporciones]] y genera el intervalo de Wilson de los [[intervalos-para-una-proporcion]].

## Formulario

:::formula[Estadístico score]
$$
S = \frac{U(\theta_0)^2}{n\,I(\theta_0)}
$$

- $S$: estadístico, comparado con $\chi^2_1$; $U(\theta_0)$: score evaluada en el valor nulo; $I(\theta_0)$: información de Fisher por observación; $n$: tamaño; $\theta_0$: valor nulo.
:::

:::formula[Proporción]
$$
S = \frac{(\hat{p} - p_0)^2}{p_0(1 - p_0)/n}
$$

- $S$: estadístico; $\hat{p}$: proporción muestral; $p_0$: valor nulo; $n$: ensayos.
:::
