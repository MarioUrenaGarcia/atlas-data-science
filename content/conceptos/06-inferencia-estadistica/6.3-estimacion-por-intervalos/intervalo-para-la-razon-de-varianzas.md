---
id: intervalo-para-la-razon-de-varianzas
titulo: Intervalo para la razón de varianzas
titulo_en: Confidence interval for a ratio of variances
alias:
  - intervalo F
  - intervalo para el cociente de varianzas
modulo: 6
submodulo: '6.3'
orden: 8
nivel: intermedio
prerrequisitos:
  - intervalo-de-confianza-para-la-varianza
  - distribucion-f-de-snedecor
etiquetas:
  - inferencia
  - intervalos
  - varianza
  - distribución F
resumen: >
  Para dos poblaciones normales independientes, el cociente de varianzas muestrales dividido entre el
  cociente verdadero sigue una distribución F, lo que da un intervalo para σ₁²/σ₂².
formula: '\Big(\frac{S_1^2/S_2^2}{F_{n_1-1,\,n_2-1;\,1-\alpha/2}},\ \frac{S_1^2/S_2^2}{F_{n_1-1,\,n_2-1;\,\alpha/2}}\Big)'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: razon
    n1: 10
    n2: 10
    razon: 2
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: degroot
publicado: true
---

## Intuición

Dos laboratorios miden la misma sustancia y se quiere saber si uno es más preciso que el otro. La pregunta no es por la diferencia de varianzas sino por su cociente: "el laboratorio A tiene el doble de varianza que el B". Con datos normales, el cociente de las varianzas muestrales, corregido por el cociente verdadero, sigue la distribución $F$ de Snedecor, y eso permite construir el intervalo.

Como en la varianza de una sola población, el intervalo es asimétrico y bastante ancho: estimar varianzas requiere muchos datos. Con muestras pequeñas, un intervalo que contiene al 1 no prueba que las varianzas sean iguales; muchas veces solo indica que no hay información suficiente.

## Definición

:::definicion[Intervalo para la razón de varianzas]
Si $X_1, \dots, X_{n_1} \sim \mathcal{N}(\mu_1, \sigma_1^2)$ y $Y_1, \dots, Y_{n_2} \sim \mathcal{N}(\mu_2, \sigma_2^2)$ son independientes, entonces
$$
\frac{S_1^2/\sigma_1^2}{S_2^2/\sigma_2^2} \sim F_{n_1 - 1,\ n_2 - 1}
$$
y el intervalo al nivel $1 - \alpha$ para $\sigma_1^2/\sigma_2^2$ es
$$
\Big(\frac{S_1^2/S_2^2}{F_{n_1-1,\,n_2-1;\,1-\alpha/2}},\ \frac{S_1^2/S_2^2}{F_{n_1-1,\,n_2-1;\,\alpha/2}}\Big).
$$
:::

:::nota[Qué significa cada símbolo]
- $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños de muestra.
- $\sigma_1^2$, $\sigma_2^2$: varianzas poblacionales; $\mu_1$, $\mu_2$: medias.
- $F_{a,\,b;\,q}$: cuantil $q$ de la $F$ con $a$ y $b$ grados de libertad.
:::

## Cómo usar la visualización

Muestras de 10 y 10 datos normales cuya razón verdadera de varianzas es 2. Cada renglón es un intervalo al 95 % para la razón; el punto es el cociente de varianzas muestrales.

Experimentos sugeridos:

1. Observar el ancho: con 10 datos por grupo los intervalos suelen ir de menos de 1 a más de 5.
2. Contar cuántos contienen al 1: a pesar de que la razón verdadera es 2, muchos lo incluyen.
3. Subir ambos tamaños a 100: los intervalos se estrechan y casi ninguno incluye al 1.

## Ejemplo

Las variedades de trigo del intervalo para la diferencia de medias: $s_1^2 = 0.358$ con $n_1 = 6$ y $s_2^2 = 0.194$ con $n_2 = 8$.

1. Cociente: $s_1^2/s_2^2 = 0.358/0.194 = 1.845$.
2. Cuantiles: $F_{5,7;\,0.025} = 0.1459$ y $F_{5,7;\,0.975} = 5.285$.
3. Intervalo: $(1.845/5.285,\ 1.845/0.1459) = (0.349,\ 12.65)$.
4. El intervalo incluye al 1, pero también razones de 10: con 6 y 8 datos no se puede afirmar casi nada sobre las varianzas.

:::figura[Grupos de 6 y 8 datos con razón verdadera 1.8, como en el ejemplo: intervalos enormes.]{componente="IntervalCoverage"}
```yaml
modo: razon
n1: 6
n2: 8
razon: 1.8
```
:::

## Propiedades

- **Exacto bajo normalidad** de ambas poblaciones.
- **Recíproco:** el intervalo para $\sigma_2^2/\sigma_1^2$ se obtiene invirtiendo los extremos, usando $F_{a,b;\,q} = 1/F_{b,a;\,1-q}$.
- **Asimétrico y ancho,** sobre todo con pocos grados de libertad.
- **Muy sensible a la no normalidad,** igual que el intervalo para una varianza: su derivación depende de que cada cociente $(n - 1)S^2/\sigma^2$ sea ji cuadrada, y con colas pesadas la cobertura real cae por debajo del nivel nominal, como muestra [[intervalo-de-confianza-para-la-varianza]].

:::figura[Cincuenta datos por grupo: los intervalos se concentran alrededor de 2.]{componente="IntervalCoverage"}
```yaml
modo: razon
n1: 50
n2: 50
razon: 2
```
:::

## Errores comunes

- **Concluir que las varianzas son iguales porque el intervalo contiene 1.** Con muestras pequeñas el intervalo contiene casi cualquier razón razonable.
- **Usarlo como paso previo obligatorio para elegir el intervalo de diferencia de medias.** Es poco potente y sensible a la normalidad; usar Welch directamente es más seguro.
- **Restar varianzas en lugar de dividirlas.** El pivote exacto existe para el cociente, no para la diferencia.

:::figura[Grupos de 5 con razón verdadera 3: buena parte de los intervalos incluye el 1, aunque las varianzas sean muy distintas.]{componente="IntervalCoverage"}
```yaml
modo: razon
n1: 5
n2: 5
razon: 3
```
:::

## Conexiones

Extiende el [[intervalo-de-confianza-para-la-varianza]] a dos grupos con la [[distribucion-f-de-snedecor]]. Se relaciona con el [[intervalo-para-la-diferencia-de-medias]], donde la igualdad de varianzas es un supuesto.

## Formulario

:::formula[Pivote F]
$$
\frac{S_1^2/\sigma_1^2}{S_2^2/\sigma_2^2} \sim F_{n_1 - 1,\ n_2 - 1}
$$

- $S_i^2$: varianzas muestrales; $\sigma_i^2$: poblacionales; $n_i$: tamaños; $F_{n_1-1,\,n_2-1}$: distribución $F$ con $n_1 - 1$ y $n_2 - 1$ grados de libertad.
:::

:::formula[Intervalo para la razón]
$$
\Big(\frac{S_1^2/S_2^2}{F_{n_1-1,\,n_2-1;\,1-\alpha/2}},\ \frac{S_1^2/S_2^2}{F_{n_1-1,\,n_2-1;\,\alpha/2}}\Big)
$$

- $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños; $F_{a,\,b;\,q}$: cuantil $q$ de la $F$ con $a$ y $b$ grados de libertad; $1 - \alpha$: nivel de confianza.
:::

:::formula[Relación entre cuantiles]
$$
F_{a,\,b;\,q} = \frac{1}{F_{b,\,a;\,1-q}}
$$

- $F_{a,\,b;\,q}$: cuantil $q$ de la $F$; $a$, $b$: grados de libertad; $q$: probabilidad.
:::
