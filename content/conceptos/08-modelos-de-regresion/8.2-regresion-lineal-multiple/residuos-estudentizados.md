---
id: residuos-estudentizados
titulo: Residuos estudentizados
titulo_en: Studentized residuals
alias:
  - residuos estandarizados
  - residuos estudentizados internos
  - residuos estudentizados externos
  - residuos eliminados estudentizados
modulo: 8
submodulo: '8.2'
orden: 28
nivel: intermedio
prerrequisitos:
  - apalancamiento
  - distribucion-t-de-student
relaciones:
  - tipo: relacionado
    id: correccion-de-bonferroni
etiquetas:
  - diagnóstico
  - valores atípicos
  - residuos
  - distribución t
resumen: >
  Divide cada residuo entre su propia desviación estimada, que depende del apalancamiento; la versión
  externa estima la varianza sin el punto y sigue una t, lo que permite detectar atípicos en la respuesta.
formula: 't_i = \frac{e_i}{s_{(i)}\sqrt{1 - h_{ii}}}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: estudentizados
    valores:
      posicion: 2
      n: 20
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una planta de inyección de plástico ajusta el peso de las piezas contra la temperatura del molde y quiere saber si alguna pieza es atípica. Comparar los residuos crudos no basta: los residuos de piezas fabricadas a temperaturas extremas son más chicos por construcción, porque la recta se acerca a esas observaciones de apalancamiento alto. Un residuo de 3 gramos significa cosas distintas en el centro y en un extremo.

El **residuo estudentizado** pone a todos los residuos en la misma escala dividiendo cada uno entre su propia desviación estimada. Queda un problema: si la pieza es atípica, infla la estimación de la varianza que se usa para dividir, y su residuo estandarizado se ve menos extremo de lo que es. La versión **externa** resuelve esto estimando la varianza sin esa pieza: el punto no puede esconderse detrás de la variabilidad que él mismo provoca, y el cociente sigue una distribución $t$ conocida.

## Definición

En el modelo lineal con $n$ observaciones y $p$ coeficientes, el residuo ordinario $e_i = y_i - \hat y_i$ tiene varianza $\sigma^2(1 - h_{ii})$, donde $\sigma^2$ es la varianza del error y $h_{ii}$ el apalancamiento de la observación $i$. Con $s^2 = \sum_j e_j^2/(n - p)$:

- **Residuo estudentizado interno** (o estandarizado):
$$r_i = \frac{e_i}{s\sqrt{1 - h_{ii}}}.$$
- **Residuo estudentizado externo** (o eliminado):
$$t_i = \frac{e_i}{s_{(i)}\sqrt{1 - h_{ii}}},$$
donde $s_{(i)}^2$ es la varianza residual del ajuste sin la observación $i$, que cumple $(n - p - 1)s_{(i)}^2 = (n - p)s^2 - e_i^2/(1 - h_{ii})$.

Si los errores son normales, independientes y de varianza constante, $t_i \sim t_{n-p-1}$ exactamente. Para buscar el atípico más extremo entre las $n$ observaciones se usa un corte de Bonferroni, $|t_i| > t_{n-p-1,\,1-\alpha/(2n)}$, donde $\alpha$ es el nivel de significancia global.

## Cómo usar la visualización

El panel izquierdo muestra las piezas y una observación móvil arrastrable con su residuo marcado. El panel derecho tiene una barra por observación con su residuo estudentizado externo y, como anillo, el interno; las líneas punteadas marcan el corte de Bonferroni al 5 %. La reproducción desliza la observación móvil desde el centro hasta la posición elegida.

Sube la observación móvil en el centro y observa que la barra crece más rápido que el anillo. Llévala a la posición lejana y fuera de la recta y compara: la recta se acerca al punto y el residuo crudo baja, pero el estudentizado externo sigue grande. Aumenta $n$ y observa que el corte de Bonferroni sube.

## Ejemplo

En una regresión con $n = 20$ piezas y $p = 2$, la suma de cuadrados residual es 58 g², y una pieza tiene residuo $e = 6$ g con apalancamiento $h = 0.10$.

1. $s^2 = 58/18 = 3.22$, $s = 1.80$; $\sqrt{1 - h} = 0.949$.
2. Residuo interno: $r = 6/(1.80 \times 0.949) = 3.52$.
3. Varianza sin la pieza: $(58 - 36/0.90)/17 = (58 - 40)/17 = 1.06$, $s_{(i)} = 1.03$.
4. Residuo externo: $t = 6/(1.03 \times 0.949) = 6.14$.
5. Corte de Bonferroni con $\alpha = 0.05$: $t_{17,\,1-0.05/40} = t_{17,\,0.99875} \approx 3.54$. La pieza es atípica.

:::figura[Atípico en el centro: la observación 12 unidades arriba de la recta tiene residuo interno 2.78 y externo 4.89, contra el corte de Bonferroni ±3.74: solo el externo lo cruza.]{componente="RegressionPlayground"}
```yaml
modo: estudentizados
valores:
  posicion: 2
  n: 12
```
:::

## Propiedades

- **Relación monótona:** $t_i = r_i\sqrt{\dfrac{n - p - 1}{n - p - r_i^2}}$, así que $|t_i| > |r_i|$ cuando $|r_i| > 1$.
- **Cota del interno:** $|r_i| \le \sqrt{n - p}$; el externo no tiene cota y puede crecer sin límite.
- **Distribución exacta:** bajo los supuestos normales, $t_i \sim t_{n-p-1}$; $r_i^2/(n - p)$ sigue una beta, no una $t$.
- **Escala común:** ambos tienen varianza cercana a 1, a diferencia de los residuos crudos, cuya varianza depende del apalancamiento.

:::figura[El punto atrae a la recta: lejos en x y fuera de ella, el residuo crudo se reduce, pero el externo vale -7.29 y el interno -3.77.]{componente="RegressionPlayground"}
```yaml
modo: estudentizados
valores:
  posicion: 3
  n: 20
```
:::

## Errores comunes

- **Usar el corte de 2 o 3 sin corregir por comparaciones múltiples.** Con 100 observaciones normales se esperan unas 5 con $|t_i| > 2$; el corte de Bonferroni evita declarar atípicos por azar.
- **Llamar residuo estudentizado al residuo dividido entre $s$.** Falta el factor $\sqrt{1 - h_{ii}}$, que es lo que corrige el apalancamiento.
- **Confundir atípico con influyente.** Un residuo estudentizado grande en una observación de apalancamiento bajo mueve poco el ajuste.

:::figura[Sin atípicos: con la observación móvil en una posición típica y n = 60, ningún residuo externo cruza el corte de Bonferroni ±3.53; el mayor vale 2.39 en valor absoluto.]{componente="RegressionPlayground"}
```yaml
modo: estudentizados
valores:
  posicion: 0
  n: 60
```
:::

## Conexiones

Los residuos estudentizados son los [[residuos]] escalados por el [[apalancamiento]]; el externo sigue la [[distribucion-t-de-student]] y se compara con un corte de la [[correccion-de-bonferroni]]. Son el ingrediente de la [[distancia-de-cook]] y de [[dffits-y-dfbetas]], y aparecen en el gráfico cuantil-cuantil de los [[graficos-de-diagnostico-de-residuos]].

## Formulario

:::formula[Residuo estudentizado interno]
$$
r_i = \frac{e_i}{s\sqrt{1 - h_{ii}}}
$$

- $e_i$: residuo ordinario de la observación $i$.
- $s$: desviación residual con todas las observaciones.
- $h_{ii}$: apalancamiento de la observación $i$.
:::

:::formula[Residuo estudentizado externo]
$$
t_i = \frac{e_i}{s_{(i)}\sqrt{1 - h_{ii}}} \sim t_{n-p-1}
$$

- $s_{(i)}$: desviación residual sin la observación $i$.
- $n$: número de observaciones.
- $p$: número de coeficientes, el intercepto incluido.
- $t_{n-p-1}$: distribución $t$ de Student con $n - p - 1$ grados de libertad.
:::

:::formula[Varianza sin la observación]
$$
(n - p - 1)\,s_{(i)}^2 = (n - p)\,s^2 - \frac{e_i^2}{1 - h_{ii}}
$$

- $s^2$: varianza residual con todas las observaciones.
- $s_{(i)}^2$: varianza residual sin la observación $i$.
:::

:::formula[Relación entre ambos]
$$
t_i = r_i\sqrt{\frac{n - p - 1}{n - p - r_i^2}}
$$

- $r_i$: residuo estudentizado interno.
- $t_i$: residuo estudentizado externo.
:::

:::formula[Corte de Bonferroni]
$$
|t_i| > t_{n-p-1,\;1-\alpha/(2n)}
$$

- $\alpha$: nivel de significancia global.
- $t_{n-p-1,\,q}$: cuantil $q$ de la $t$ con $n - p - 1$ grados de libertad.
:::
