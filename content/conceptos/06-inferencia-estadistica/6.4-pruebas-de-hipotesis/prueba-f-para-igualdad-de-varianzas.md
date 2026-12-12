---
id: prueba-f-para-igualdad-de-varianzas
titulo: Prueba F para igualdad de varianzas
titulo_en: F-test for equality of variances
alias:
  - prueba F de dos varianzas
  - razón de varianzas
modulo: 6
submodulo: '6.4'
orden: 28
nivel: intermedio
prerrequisitos:
  - valor-p
  - distribucion-f-de-snedecor
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - varianzas
  - distribución F
resumen: >
  Compara las varianzas de dos poblaciones normales con el cociente de varianzas muestrales, que sigue una
  distribución F bajo igualdad. Es exacta con normalidad pero muy sensible a colas pesadas.
formula: 'F = \frac{S_1^2}{S_2^2} \sim F_{n_1 - 1,\ n_2 - 1}\quad \text{bajo}\ H_0: \sigma_1^2 = \sigma_2^2'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: varianzas
    grupos: 2
    n: 15
    razon: 2
    poblacion: normal
    resaltar: f
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Dos máquinas llenan botellas con el mismo promedio, pero una parece más irregular. La **prueba F** compara sus varianzas mediante el cociente de las varianzas muestrales. Si las varianzas verdaderas fueran iguales, el cociente rondaría 1 y su variabilidad seguiría una distribución $F$ de Snedecor, que depende de los grados de libertad de cada grupo.

La prueba es exacta solo si los datos son normales. La varianza muestral es muy sensible a los valores extremos, de modo que con colas pesadas la prueba encuentra "diferencias" de varianza que no existen. Por eso, en la práctica, se prefieren alternativas robustas como la de Levene.

## Definición

:::definicion[Prueba F]
Con muestras normales independientes de tamaños $n_1$ y $n_2$ y $H_0: \sigma_1^2 = \sigma_2^2$,
$$
F = \frac{S_1^2}{S_2^2} \sim F_{n_1 - 1,\ n_2 - 1}\quad \text{bajo}\ H_0.
$$
Bilateral: se rechaza si $F < F_{\alpha/2}$ o $F > F_{1-\alpha/2}$; el valor p es $2\min\{P(F_{n_1-1,n_2-1} \le f),\ P(F_{n_1-1,n_2-1} \ge f)\}$.
:::

:::nota[Qué significa cada símbolo]
- $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños.
- $\sigma_1^2$, $\sigma_2^2$: varianzas poblacionales; $f$: valor observado del cociente.
- $F_{a,b}$: distribución $F$ con $a$ y $b$ grados de libertad; $F_q$: su cuantil.
:::

## Cómo usar la visualización

Dos grupos de 15 datos normales; el segundo tiene desviación 2 veces mayor. A la izquierda los datos del último estudio; a la derecha, la proporción de rechazos de las pruebas F, Levene y Bartlett.

Experimentos sugeridos:

1. Con datos normales y razón 2, la prueba F detecta la diferencia con frecuencia.
2. Poner la razón en 1 y la población en colas pesadas: la F rechaza mucho más del 5 % aunque las varianzas sean iguales.
3. Comparar con Levene en ese mismo caso: se mantiene cerca del 5 %.

## Ejemplo

Dos balanzas de laboratorio pesan repetidamente la misma pieza: la primera da varianza $s_1^2 = 0.358$ mg² con $n_1 = 6$ lecturas y la segunda $s_2^2 = 0.194$ mg² con $n_2 = 8$.

1. $f = 0.358/0.194 = 1.85$.
2. Distribución de referencia: $F_{5,7}$; cuantiles $F_{0.025} = 0.146$ y $F_{0.975} = 5.29$.
3. $f$ cae entre ambos: no se rechaza.
4. Valor p bilateral: 0.44.

:::figura[Grupos pequeños, de 6, con razón de desviaciones 1.4 como en las balanzas: la prueba F casi nunca detecta la diferencia.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 2
n: 6
razon: 1.4
poblacion: normal
resaltar: f
```
:::

## Propiedades

- **Exacta** bajo normalidad.
- **Muy poco robusta** a la curtosis: con colas pesadas su nivel real se dispara.
- **Base del ANOVA:** el mismo tipo de cociente compara varianzas entre y dentro de grupos.
- **Dualidad:** corresponde al intervalo para la razón de varianzas.

:::figura[Varianzas iguales con colas pesadas: la prueba F rechaza mucho más del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 2
n: 30
razon: 1
poblacion: colas-pesadas
resaltar: f
```
:::

## Errores comunes

- **Usarla como paso previo a la prueba t.** Su falta de robustez y potencia la hacen mala guía; Welch es más seguro.
- **Aplicarla con datos no normales.** El nivel real puede ser muchas veces el nominal.
- **Olvidar que es bilateral.** Hay que considerar ambos extremos del cociente.

:::figura[Población asimétrica con varianzas iguales: la F también rechaza de más.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 2
n: 30
razon: 1
poblacion: asimetrica
resaltar: f
```
:::

## Conexiones

Usa la [[distribucion-f-de-snedecor]] y corresponde al [[intervalo-para-la-razon-de-varianzas]]. Sus alternativas robustas o para más grupos son la [[prueba-de-levene]] y la [[prueba-de-bartlett]].

## Formulario

:::formula[Estadístico F]
$$
F = \frac{S_1^2}{S_2^2}
$$

- $F$: estadístico; $S_1^2$, $S_2^2$: varianzas muestrales de cada grupo.
:::

:::formula[Valor p bilateral]
$$
p = 2\min\big\{P(F_{n_1-1,n_2-1} \le f),\ P(F_{n_1-1,n_2-1} \ge f)\big\}
$$

- $p$: valor p; $f$: cociente observado; $F_{n_1-1,n_2-1}$: distribución $F$ con $n_1 - 1$ y $n_2 - 1$ grados de libertad; $n_1$, $n_2$: tamaños.
:::
