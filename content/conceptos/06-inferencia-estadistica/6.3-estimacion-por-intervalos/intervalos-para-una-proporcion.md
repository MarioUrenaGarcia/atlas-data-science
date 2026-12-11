---
id: intervalos-para-una-proporcion
titulo: Intervalos para una proporción (Wald, Wilson, Clopper-Pearson, Agresti-Coull)
titulo_en: Confidence intervals for a proportion
alias:
  - intervalo de Wald
  - intervalo de Wilson
  - intervalo de Clopper-Pearson
  - intervalo de Agresti-Coull
modulo: 6
submodulo: '6.3'
orden: 5
nivel: intermedio
prerrequisitos:
  - nivel-de-confianza-y-cobertura
  - distribucion-muestral-de-una-proporcion
etiquetas:
  - inferencia
  - intervalos
  - proporciones
  - binomial
resumen: >
  Hay varios métodos para el intervalo de una proporción binomial. El de Wald es el más simple y el que peor
  cubre; Wilson, Agresti-Coull y Clopper-Pearson mantienen una cobertura cercana o superior a la nominal.
formula: '\text{Wilson: }\frac{\hat{p} + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{p}(1-\hat{p})}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: proporcion
    metodo: wald
    n: 30
    p: 0.1
referencias:
  - clave: agresti
  - clave: wasserman
  - clave: casella-berger
    capitulo: '9'
publicado: true
---

## Intuición

Una encuesta de 40 personas encuentra 12 que usan transporte público, $\hat{p} = 0.3$. El intervalo de libro de texto, el de **Wald**, suma y resta 1.96 errores estándar estimados. Funciona bien con muchos datos y proporciones intermedias, pero falla cerca de 0 o de 1: con 0 éxitos de 20 da el intervalo $(0, 0)$, como si no hubiera incertidumbre.

Los métodos alternativos corrigen eso de distintas maneras. **Wilson** invierte la prueba score: busca los $p$ para los que $|\hat{p} - p|$ es pequeño respecto al error estándar calculado con $p$ y no con $\hat{p}$. **Agresti-Coull** aproxima a Wilson con un truco: sumar dos éxitos y dos fracasos antes de aplicar Wald. **Clopper-Pearson** usa la distribución binomial exacta y garantiza al menos la cobertura nominal, a costa de ser algo ancho.

## Definición

Con $x$ éxitos en $n$ ensayos, $\hat{p} = x/n$ y $z = z_{1-\alpha/2}$:

:::definicion[Cuatro intervalos para una proporción]
- **Wald:** $\hat{p} \pm z\sqrt{\hat{p}(1 - \hat{p})/n}$.
- **Wilson:** $\dfrac{\hat{p} + z^2/(2n) \pm z\sqrt{\hat{p}(1 - \hat{p})/n + z^2/(4n^2)}}{1 + z^2/n}$.
- **Agresti-Coull:** con $\tilde{n} = n + z^2$ y $\tilde{p} = (x + z^2/2)/\tilde{n}$, el intervalo $\tilde{p} \pm z\sqrt{\tilde{p}(1 - \tilde{p})/\tilde{n}}$.
- **Clopper-Pearson:** $\big[B_{\alpha/2}(x,\ n - x + 1),\ B_{1-\alpha/2}(x + 1,\ n - x)\big]$, con cuantiles de distribuciones beta (extremo 0 si $x = 0$ y 1 si $x = n$).
:::

Wald y Agresti-Coull pueden salirse de $[0, 1]$; Wilson y Clopper-Pearson no.

:::nota[Qué significa cada símbolo]
- $x$: número de éxitos; $n$: número de ensayos; $\hat{p} = x/n$: proporción muestral.
- $z$: cuantil normal $z_{1-\alpha/2}$, 1.96 para 95 %.
- $\tilde{n}$, $\tilde{p}$: tamaño y proporción ajustados de Agresti-Coull.
- $B_q(a, b)$: cuantil $q$ de la distribución beta con parámetros $a$ y $b$.
:::

## Cómo usar la visualización

Muestras binomiales de 30 ensayos con $p = 0.1$. A la izquierda, los intervalos recientes del método elegido; a la derecha, la cobertura exacta del método para cada $p$ entre 0 y 1, con el valor actual marcado y la línea del 95 %.

Experimentos sugeridos:

1. Con Wald, la curva de cobertura cae muy por debajo de 0.95 cerca de los extremos; en $p = 0.1$ está cerca de 0.81.
2. Cambiar a Wilson: la curva oscila alrededor de 0.95 sin hundirse.
3. Cambiar a Clopper-Pearson: la curva queda siempre por encima de 0.95; es conservador.

## Ejemplo

Encuesta con 12 usuarios de transporte público entre 40 personas, al 95 %.

1. Wald: $0.3 \pm 1.96\sqrt{0.21/40} = (0.158,\ 0.442)$.
2. Wilson: $(0.181,\ 0.454)$, desplazado hacia 0.5.
3. Agresti-Coull: $\tilde{n} = 43.84$, $\tilde{p} = 0.318$, intervalo $(0.180,\ 0.455)$.
4. Clopper-Pearson: $(0.166,\ 0.465)$, el más ancho.
5. Con 1 éxito en 20: Wald da $(-0.046,\ 0.146)$, imposible por abajo; Wilson da $(0.009,\ 0.236)$.

:::figura[Wilson con 40 ensayos y p = 0.3, como en la encuesta: la cobertura exacta oscila alrededor de 0.95.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: wilson
n: 40
p: 0.3
```
:::

## Propiedades

- **Cobertura con $n = 20$ y $p = 0.05$:** Wald 0.64, Wilson 0.92, Agresti-Coull 0.98 y Clopper-Pearson 0.98.
- **Oscilación:** por ser la binomial discreta, la cobertura de todos los métodos oscila con $p$ y $n$.
- **Clopper-Pearson es exacto en el sentido de garantizar** cobertura mínima $1 - \alpha$ para todo $p$.
- **Wilson y Agresti-Coull** son las recomendaciones habituales por su buen equilibrio entre ancho y cobertura.

:::figura[Clopper-Pearson con 20 ensayos y p = 0.05: la cobertura nunca baja de 0.95, pero los intervalos son anchos.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: clopper-pearson
n: 20
p: 0.05
```
:::

## Errores comunes

- **Usar Wald con proporciones pequeñas o pocas observaciones.** Su cobertura puede ser muy inferior a la nominal.
- **Creer que "exacto" significa cobertura exactamente igual al nivel.** Clopper-Pearson garantiza al menos ese nivel, y suele quedar por encima.
- **Recortar a $[0, 1]$ un intervalo de Wald y darlo por bueno.** Recortar no corrige la cobertura.

:::figura[Agresti-Coull con 20 ensayos y p = 0.05: sumar dos éxitos y dos fracasos basta para recuperar la cobertura.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: agresti-coull
n: 20
p: 0.05
```
:::

## Conexiones

Estos intervalos aplican el [[nivel-de-confianza-y-cobertura]] a la [[distribucion-muestral-de-una-proporcion]] y a la [[distribucion-binomial]]. Clopper-Pearson usa cuantiles de la [[distribucion-beta]]. El intervalo de razón de verosimilitudes, otra alternativa, se estudia en los [[intervalos-basados-en-verosimilitud]].

## Formulario

:::formula[Wald]
$$
\hat{p} \pm z\sqrt{\frac{\hat{p}(1 - \hat{p})}{n}}
$$

- $\hat{p}$: proporción muestral; $n$: ensayos; $z$: cuantil normal.
:::

:::formula[Wilson]
$$
\frac{\hat{p} + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{p}(1 - \hat{p})}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}
$$

- Centro desplazado hacia 0.5 y error estándar calculado con la proporción hipotética.
:::

:::formula[Agresti-Coull]
$$
\tilde{p} \pm z\sqrt{\frac{\tilde{p}(1 - \tilde{p})}{\tilde{n}}},\qquad \tilde{n} = n + z^2,\ \ \tilde{p} = \frac{x + z^2/2}{\tilde{n}}
$$

- $x$: éxitos; con $z = 1.96$ equivale a sumar casi dos éxitos y dos fracasos.
:::

:::formula[Clopper-Pearson]
$$
\big[B_{\alpha/2}(x,\ n - x + 1),\ B_{1-\alpha/2}(x + 1,\ n - x)\big]
$$

- $B_q(a, b)$: cuantil $q$ de la beta con parámetros $a$, $b$.
:::
